export type Embed = {
  readonly workspace: string;
  readonly widget: string;
  readonly version: string;
  readonly height?: number;
};

const ID = "([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})";
const MARKER = new RegExp(`^\\[pi-inline-widget\\]: /${ID}/${ID}/([1-9][0-9]{0,8})(?: "height=([1-9][0-9]{2})")?$`);

/** An explicit opt-in reference definition, in its own final paragraph. Never interpret HTML or arbitrary URLs. */
export function embedFromAnswer(markdown: string): Embed | undefined {
  const lines = markdown.trimEnd().split(/\r?\n/);
  const marker = lines.pop();
  if (marker === undefined || lines.length === 0 || lines.at(-1)?.trim() !== "") return;
  const match = MARKER.exec(marker);
  if (match === null) return;
  // Don't treat a marker in an unfinished top-level code example as an embed.
  let fence: string | undefined;
  for (const line of lines) {
    const block = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!block) continue;
    const opener = block[1]!;
    const rest = block[2]!;
    if (!fence) {
      if (opener[0] !== "`" || !rest.includes("`")) fence = opener;
    } else if (opener[0] === fence[0] && opener.length >= fence.length && rest.trim() === "") {
      fence = undefined;
    }
  }
  if (fence !== undefined) return;
  const height = match[4] === undefined ? undefined : Number(match[4]);
  if (height !== undefined && (height < 120 || height > 800)) return;
  return { workspace: match[1]!, widget: match[2]!, version: match[3]!, ...(height === undefined ? {} : { height }) };
}
