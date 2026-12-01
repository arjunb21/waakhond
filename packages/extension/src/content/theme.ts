/** Light or dark, from the chat site's actual background (not the OS setting). */
export function hostTheme(doc: Document): "light" | "dark" {
  const view = doc.defaultView;
  for (const node of [doc.body, doc.documentElement]) {
    if (!node || !view) continue;
    const rgb = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(view.getComputedStyle(node).backgroundColor);
    if (!rgb || rgb[4] === "0") continue;
    const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128 ? "dark" : "light";
  }
  return view?.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
