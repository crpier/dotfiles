// The untrusted frame can suggest its height, but never command other UI or access the host DOM.
export const fitChannel = "crpier.inline-widgets.height";
export const themeChannel = "crpier.inline-widgets.theme";
export const themeColors = {
  "--pi-text": "--semantic-color-text-primary",
  "--pi-muted": "--semantic-color-text-secondary",
  "--pi-chart": "--semantic-color-background-fill-data-viz-400",
} as const;
export const minHeight = 96;
export const maxHeight = 640;

export function fittedHeight(data: unknown, chrome: number): number | undefined {
  if (!data || typeof data !== "object" || !("channel" in data) || data.channel !== fitChannel ||
    !("height" in data) || typeof data.height !== "number" || !Number.isFinite(data.height) || data.height <= 0) return;
  return Math.min(maxHeight, Math.max(minHeight, Math.ceil(data.height + Math.max(0, chrome))));
}

const inlineFrame = `<style>
:root[data-pi-inline], :root[data-pi-inline] body { background: transparent !important; }
:where(:root[data-pi-inline]) { color: var(--pi-text, CanvasText); font-family: system-ui, sans-serif; }
</style><script>(() => {
  window.addEventListener('message', ({source, data}) => {
    if (source !== window.parent || data?.channel !== ${JSON.stringify(themeChannel)}) return;
    if (data.scheme !== 'dark' && data.scheme !== 'light') return;
    const root = document.documentElement;
    root.style.colorScheme = data.scheme;
    root.setAttribute('data-pi-inline', '');
    for (const name of ${JSON.stringify(Object.keys(themeColors))}) {
      const color = data.colors?.[name];
      if (typeof color === 'string' && CSS.supports('color', color)) root.style.setProperty(name, color);
      else root.style.removeProperty(name);
    }
  });
  const start = () => {
    const body = document.body;
    if (!body || window.parent === window) return;
    let last = 0;
    const report = () => {
      const box = body.getBoundingClientRect();
      const bottomMargin = parseFloat(getComputedStyle(body).marginBottom) || 0;
      const height = Math.ceil(box.top + window.scrollY + Math.max(box.height, body.scrollHeight) + bottomMargin);
      if (height === last) return;
      last = height;
      window.parent.postMessage({channel: ${JSON.stringify(fitChannel)}, height}, '*');
    };
    new ResizeObserver(report).observe(body);
    window.addEventListener('resize', report);
    window.addEventListener('load', report, {once: true});
    requestAnimationFrame(report);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
})();</script>`;

export function withInlineFrame(html: string): string {
  const closing = /<\/body\s*>(?:\s*<\/html\s*>)?\s*$/i.exec(html);
  return closing ? html.slice(0, closing.index) + inlineFrame + closing[0] : html + inlineFrame;
}
