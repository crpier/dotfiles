#!/usr/bin/python3
"""Read desktop Roam results, retaining only aggregate diagnostics on disk."""
import argparse
from collections import Counter, defaultdict
from contextlib import closing
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import time

ROOT = Path.home()/'.local/share/pi-roam-trial/workers'
WATCHER = r'(?im)^(?:[^\n]{0,180}(?:watcher|files are no longer watched)[^\n]{0,100}\bEMFILE\b|[^\n]{0,160}\bEMFILE: [^\n]{0,120}\bwatch\b)'
STOCK = r'(?m)^RuntimeError: Disposable Stock run failed$'
INTERRUPTED = r'(?m)^\[error\] Tool [\w.-]+ was interrupted and may have partially run'
RULES = {
    'watcher resource pressure': WATCHER,
    'Stock harness failure': STOCK,
    'interrupted (not aborted)': INTERRUPTED,
    'missing executable': r'which: no \S+ in \(|: command not found',
    'missing path': r'No such file or directory|ENOENT:',
    'schema validation': 'Validation failed for tool',
    'image transfer': 'invalid image output',
    'JSON parsing': 'Unexpected end of JSON|JSONDecodeError|in JSON at position',
    'deadline': 'Command timed out after|MCP request timed out',
    'assertion': 'AssertionError|ERR_ASSERTION',
}

# Match explicit diagnostics, not the mere presence of a test command or a path.
CATEGORIES = ('Agent/tool use', 'Infrastructure', 'Development feedback',
              'Likely negative probe', 'Unclassified')


def classify(tool, command, output):
    agent, infra, feedback, probe, unknown = CATEGORIES
    cmd = command.strip()
    body, marker, harness = output.rpartition('<harness>')
    if not marker:
        body, harness = output, ''
    # A deadline can interrupt a multi-stage call after earlier tests passed.
    if 'Command timed out' in harness or re.search(INTERRUPTED,harness):
        return unknown
    if tool != 'bash':
        if re.search(r'Validation failed for tool |invalid image output|Offset \d+ is beyond end|'
                     r'Script error:\s*(?:SyntaxError|TypeError):|subagents: .* exists already:', output):
            return agent
        if re.search(r'MCP request timed out|Web search failed \(', output):
            return infra
        return unknown

    status_one = bool(re.search(r'Command exited with code 1\b',harness))
    if re.search(WATCHER, body) and re.search(STOCK, body):
        return infra
    # Require traceback evidence and an assertion verdict, not any RuntimeError.
    if status_one and re.search(r'^Traceback \(most recent call last\):$',body,re.M) and re.search(
            r'^AssertionError(?::[^\n]*)?\s*\Z',body,re.M):
        return feedback
    # Do not infer the result of earlier pipeline stages or compound commands.
    if status_one and not body.strip() and re.fullmatch(
            r'(?:rg|grep|command -v|which) [^;&|<>`$\n]+', cmd):
        return probe
    if re.search(r'cannot find -l[\w.+-]+:|error while loading shared libraries:|'
                 r'ModuleNotFoundError: No module named|ERR_MODULE_NOT_FOUND|'
                 r'error: unable to read sha1 file of |Could not resolve host:|'
                 r'^.*?: [\w./-]+: command not found$', body, re.M):
        return infra
    if re.search(r'^(?:/\S*/)?bash: .*?(?:syntax error near|unexpected EOF while looking)',body,re.M):
        return agent
    # A standalone test runner verdict is stronger than an incidental mention
    # of 'test', 'error', 'failed=0' or an assertion in printed source.
    if re.search(r'^(?:(?:verify: )?failed suites: .+|✖ failing tests:|# fail [1-9]|(?:assertion_)?failed in [\w.:-]+|'
                 r'refused [\w.-]+\.[^\n]+|error: \d+ definition\(s\) refused|'
                 r'FAILED \((?:failures|errors)=|not ok \d+ - |ℹ fail [1-9]|'
                 r'error\[E\d+\]:|.*?\(\d+,\d+\): error TS\d+:)|'
                 r'\bpicked=\d+ executed=\d+ passed=\d+ (?:failed=[1-9]|failed=0 skipped=\d+ refused=[1-9])',
                 body, re.M):
        return feedback
    if re.search(r'\b(?:pytest|test|verify|unittest|cargo|vitest)\b',cmd) and re.search(
            r'^(?:AssertionError\b|\s*ERR_ASSERTION\b|.*\[ERR_ASSERTION\])',body,re.M):
        return feedback
    return unknown


class Window:
    def __init__(self):
        self.groups = defaultdict(Counter)
        self.breakdown = {label: Counter() for label in CATEGORIES}
        self.sessions = set()
        self.hints = defaultdict(Counter)
        self.pending = {}
        self.recovered = []

    def add(self, session, cv, child, m, arg):
        tool = m['toolName']
        self.sessions.add(session)
        output = '\n'.join(x.get('text','') for x in m['content'])
        error = m['isError']
        abort = error and 'was aborted' in output[-150:]
        duration = m.get('durationMs') or 0
        for name in ('ALL', 'child' if child else 'root', 'tool:'+tool):
            c = self.groups[name]
            c['calls'] += 1
            c['errors'] += int(error and not abort)
            c['aborts'] += int(abort)
            c['abort_ms' if abort else 'ms'] += duration
            if error and not abort:
                c['error_ms'] += duration
            if not abort:
                c['max_ms'] = max(c['max_ms'],duration)
        command = arg.get('command','') if isinstance(arg,dict) else ''
        if error and not abort:
            bucket = self.breakdown[classify(tool,command,output)]
            bucket['calls'] += 1
            bucket['ms'] += duration
            for label, pattern in RULES.items():
                if re.search(pattern,output):
                    self.hints[label][session] += 1
            if tool=='bash' and 'exited with code 1' in output[-150:] and re.search(r'(?:^|[;|\n])\s*(rg|grep)\s+[^;|\n]+$',command.strip()):
                self.hints['possible search miss'][session] += 1
        elif not error and tool=='bash' and re.search(r'^124 0$',output,re.M):
            self.hints['possible masked pipeline timeout'][session] += 1
        if not command or abort:
            return
        key = (session,cv,hashlib.sha256(command.encode()).digest())
        if error:
            self.pending.setdefault(key,m['timestamp'])
        elif key in self.pending:
            self.recovered.append(m['timestamp']-self.pending.pop(key))

    def lines(self):
        yield f'{len(self.sessions)} active sessions; execution seconds are cumulative, not CPU time.'
        yield 'Group                       Calls Errors Aborts   Err%   Nonabort_s  Error_s Abort_s Max_nonabort_s'
        for name,c in sorted(self.groups.items()):
            n = c['calls']-c['aborts']
            pct = f"{100*c['errors']/n:.2f}" if n else '-'
            yield f"{name:27} {c['calls']:5} {c['errors']:6} {c['aborts']:6} {pct:>6} {c['ms']/1000:12.1f} {c['error_ms']/1000:8.1f} {c['abort_ms']/1000:7.1f} {c['max_ms']/1000:14.1f}"
        yield 'Estimated error breakdown (one label per error; excludes aborts; raw errors unchanged):'
        for label,c in self.breakdown.items():
            yield f"  {label:23} {c['calls']:5} calls  {c['ms']/1000:9.1f}s"
        yield 'Signals (overlapping, not causes):'
        for label,h in sorted(self.hints.items(),key=lambda x:-x[1].total()):
            yield f'  {label}: {h.total()} calls across {len(h)} sessions'
        yield f'Identical Bash retries later successful in same conversation: {len(self.recovered)} sequences; {sum(self.recovered)/1000:.1f}s summed elapsed gaps. Changed commands not matched.'


def scan(root, end, size):
    periods = [Window(),Window()]
    files = sorted(root.glob('*/store.sqlite'))
    if not files:
        raise RuntimeError('No worker stores found')
    for path in files:
        args = {}
        with closing(sqlite3.connect(path.as_uri()+'?mode=ro',uri=True)) as db:
            db.execute('BEGIN')
            children = {i for i,r in db.execute('SELECT id,record FROM [pi.harness.durable:conversations]') if json.loads(r).get('owner')}
            rows = db.execute('SELECT conversation_id,record FROM [pi.harness.durable:entries] ORDER BY id')
            for cv,raw in rows:
                if 'pi.tool-result' not in raw and 'pi.assistant' not in raw:
                    continue
                for m in json.loads(raw).get('model',[]):
                    if m['role']=='assistant':
                        for t in m['content']:
                            if t['type']=='toolCall':
                                args[cv,t['id']] = t['arguments']
                    elif m['role']=='toolResult':
                        arg = args.pop((cv,m['toolCallId']),None)
                        age = end-m['timestamp']
                        if 0 <= age < size*2:
                            periods[age//size].add(path.parent.name,cv,cv in children,m,arg)
    if not any(w.sessions for w in periods):
        raise RuntimeError('No results in either window; check activity and schema')
    return periods

if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--days',type=int,default=7)
    opts = parser.parse_args()
    if opts.days<1:
        parser.error('days must be positive')
    end = int(time.time()*1000)
    size = opts.days*86400000
    for i,w in enumerate(scan(ROOT,end,size)):
        stop = end-i*size
        print(datetime.fromtimestamp((stop-size)/1000).astimezone(),'to',datetime.fromtimestamp(stop/1000).astimezone())
        print(*w.lines(),sep='\n',end='\n\n')
