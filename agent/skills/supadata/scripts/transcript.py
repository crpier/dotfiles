#!/usr/bin/env python3
"""Retrieve Supadata transcripts using only Python's standard library."""
import argparse
import json
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE_URL = "https://api.supadata.ai/v1"
KEY_FILE = Path.home() / ".config/supadata/api-key"


class TranscriptError(Exception):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # Never forward the authentication header to a redirect target.
        return None


def load_key():
    key = os.environ.get("SUPADATA_API_KEY", "").strip()
    if not key:
        try:
            key = KEY_FILE.read_text().strip()
        except FileNotFoundError:
            pass
        except OSError:
            raise TranscriptError(f"Cannot read credential file: {KEY_FILE}") from None
    if not key:
        raise TranscriptError(
            f"No Supadata API key. Fill {KEY_FILE} locally or set SUPADATA_API_KEY."
        )
    if any(c.isspace() for c in key):
        raise TranscriptError("The API key must be a single token, without whitespace.")
    return key


def request_json(path, key, params=None, timeout=120):
    url = BASE_URL + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={
        "x-api-key": key, "Accept": "application/json",
        "User-Agent": "pi-supadata-transcript/1.0",
    })
    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=timeout) as response:
            status = response.status
            data = json.load(response)
    except urllib.error.HTTPError as exc:
        hints = {
            401: "Authentication failed; check the locally stored key.",
            402: "Insufficient credits or plan access.",
            403: "Access denied or plan restriction.",
            404: "Video or job not found, private, or expired.",
            429: "Rate or quota limit reached; check the dashboard before retrying.",
        }
        raise TranscriptError(
            f"Supadata HTTP {exc.code}. " + hints.get(exc.code, "Request failed; no automatic retry was made.")
        ) from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise TranscriptError(
            "Network error or timeout. The request may still be billable; avoid blindly resubmitting."
        ) from None
    except (ValueError, UnicodeError):
        raise TranscriptError("Supadata returned invalid JSON.") from None
    if status == 206:
        raise TranscriptError("No native transcript available (HTTP 206); AI generation requires explicit opt-in.")
    if not isinstance(data, dict):
        raise TranscriptError("Unexpected Supadata response format.")
    return data


def wait_for_job(job_id, key, max_wait=600, interval=1):
    deadline = time.monotonic() + max_wait
    path = "/transcript/" + urllib.parse.quote(job_id, safe="")
    while time.monotonic() < deadline:
        data = request_json(path, key, timeout=min(120, max(1, deadline - time.monotonic())))
        status = data.get("status")
        if status == "completed":
            # REST docs show top-level content; some SDK versions wrap it in result.
            return data.get("result", data)
        if status == "failed":
            raise TranscriptError("Supadata transcription job failed; check the dashboard for details.")
        if status not in ("queued", "active"):
            raise TranscriptError("Unexpected Supadata job status.")
        time.sleep(min(interval, max(0, deadline - time.monotonic())))
    raise TranscriptError(
        f"Polling timed out. Resume with --job-id {job_id}; do not submit the video again."
    )


def render(data, as_json=False):
    if not isinstance(data, dict) or "content" not in data:
        raise TranscriptError("Response did not contain a transcript.")
    content = data["content"]
    if not isinstance(content, (str, list)):
        raise TranscriptError("Unexpected transcript content format.")
    if as_json:
        return json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if isinstance(content, str):
        return content.rstrip() + "\n"
    lines = []
    for chunk in content:
        if not isinstance(chunk, dict) or not isinstance(chunk.get("text"), str):
            raise TranscriptError("Unexpected transcript chunk format.")
        seconds = int(chunk.get("offset", 0) / 1000)
        lines.append(f"[{seconds // 3600:02d}:{seconds // 60 % 60:02d}:{seconds % 60:02d}] {chunk['text']}")
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", nargs="?", help="Public video URL (YouTube or another supported platform)")
    parser.add_argument("--job-id", help="Resume polling an existing job without another transcription charge")
    parser.add_argument("--lang", help="Preferred language; inspect returned metadata for actual language")
    parser.add_argument("--mode", choices=("native", "auto", "generate"), default="native",
                        help="Default: native. auto/generate can incur AI generation charges.")
    parser.add_argument("--timestamps", action="store_true", help="Request timestamped chunks")
    parser.add_argument("--json", action="store_true", help="Return complete result JSON, including language metadata")
    parser.add_argument("--output", type=Path, help="Save result to a file instead of stdout (overwrites existing file)")
    parser.add_argument("--max-wait", type=float, default=600, help="Maximum job polling seconds (default: 600)")
    args = parser.parse_args()
    if bool(args.url) == bool(args.job_id):
        parser.error("Provide either a video URL or --job-id, not both.")
    if not 0 < args.max_wait < float("inf"):
        parser.error("--max-wait must be positive and finite.")
    if args.url:
        url = urllib.parse.urlsplit(args.url)
        if url.scheme not in ("http", "https") or not url.netloc:
            parser.error("Provide a complete http(s) video URL.")
        platforms = ("youtube.com", "youtu.be", "tiktok.com", "instagram.com", "x.com", "twitter.com", "facebook.com", "fb.watch")
        host = (url.hostname or "").lower()
        platform_url = any(host == domain or host.endswith("." + domain) for domain in platforms)
        if args.mode == "native" and not platform_url:
            parser.error("Native mode requires a supported platform URL. Direct media files always generate AI transcripts; explicitly choose --mode generate.")
    key = ""
    try:
        key = load_key()
        if args.job_id:
            data = wait_for_job(args.job_id, key, args.max_wait)
        else:
            params = {"url": args.url, "text": str(not args.timestamps).lower(), "mode": args.mode}
            if args.lang:
                params["lang"] = args.lang
            data = request_json("/transcript", key, params)
            if "jobId" in data:
                job_id = data["jobId"]
                if not isinstance(job_id, str) or not job_id:
                    raise TranscriptError("Invalid job ID in Supadata response.")
                print(f"Supadata job: {job_id} (retain this ID to resume polling).", file=sys.stderr)
                data = wait_for_job(job_id, key, args.max_wait)
        output = render(data, args.json)
        if args.output:
            args.output.write_text(output, encoding="utf-8")
            print(f"Saved transcript to {args.output}", file=sys.stderr)
        else:
            sys.stdout.write(output)
        return 0
    except (TranscriptError, OSError, ValueError) as exc:
        message = str(exc)
        if key:
            message = message.replace(key, "[REDACTED]")
        print(f"Error: {message}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("Interrupted. If a job ID was printed, use --job-id to resume.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    sys.exit(main())
