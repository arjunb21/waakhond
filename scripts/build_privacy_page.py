"""Builds docs/privacy.html (served by GitHub Pages) from PRIVACY.md. No dependencies.
Run: python3 scripts/build_privacy_page.py"""
import html, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
lines = (root / "PRIVACY.md").read_text().split("\n")
out, in_list, in_table = [], False, False
def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"\*(.+?)\*", r"<em>\1</em>", t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    return re.sub(r"(https://github\.com/[\w/.-]+)", r'<a href="\1">\1</a>', t)
for l in lines:
    if l.startswith("|"):
        cells = [c.strip() for c in l.strip("|").split("|")]
        if set("".join(cells)) <= set("-: "):
            continue
        tag = "td" if in_table else "th"
        if not in_table:
            out.append("<table>"); in_table = True
        out.append("<tr>" + "".join(f"<{tag}>{inline(c)}</{tag}>" for c in cells) + "</tr>"); continue
    if in_table:
        out.append("</table>"); in_table = False
    if l.startswith("- "):
        if not in_list:
            out.append("<ul>"); in_list = True
        out.append(f"<li>{inline(l[2:])}</li>"); continue
    if in_list:
        out.append("</ul>"); in_list = False
    if l.startswith("# "): out.append(f"<h1>{inline(l[2:])}</h1>")
    elif l.startswith("## "): out.append(f"<h2>{inline(l[3:])}</h2>")
    elif l.strip(): out.append(f"<p>{inline(l)}</p>")
if in_list: out.append("</ul>")
if in_table: out.append("</table>")
style = """:root { --band:#ffd21f; --ink:#141410; --ink-2:#55544c; --rule:rgb(20 20 16 / .16); color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --ink:#f2f0e8; --ink-2:#b4b1a5; --rule:rgb(242 240 232 / .18); } body { background:#1c1c19; } }
body { margin:0; font:16px/1.6 "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif; color:var(--ink); }
header { background:var(--band); color:#141410; padding:18px 24px; } header p { margin:0; font-weight:700; font-size:18px; }
main { max-width:68ch; margin:0 auto; padding:24px; } h1 { font-size:28px; line-height:1.2; margin:8px 0 4px; letter-spacing:-0.01em; }
h2 { font-size:19px; margin:32px 0 6px; } table { border-collapse:collapse; width:100%; font-size:15px; margin:8px 0; }
th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--rule); vertical-align:top; }
code { font:14px ui-monospace, Menlo, Consolas, monospace; } a { color:inherit; text-underline-offset:3px; } em { color:var(--ink-2); }"""
page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacy policy: Waakhond</title>
<!-- Generated from PRIVACY.md by scripts/build_privacy_page.py. No scripts, no trackers, no external resources. -->
<style>
{style}
</style>
</head>
<body>
<header><p>Waakhond</p></header>
<main>
{chr(10).join(out)}
</main>
</body>
</html>
"""
(root / "docs" / "privacy.html").write_text(page)
print("docs/privacy.html written")
