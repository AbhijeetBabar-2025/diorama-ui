#!/usr/bin/env python3
"""Make a Diorama app ready to host: a share picture and a tab icon, from its own scene and theme.

  python3 share.py <index.html> [--step lesson-id/2] [--mode dark] [--state '{"n": 3}']

Writes og.png (1200x630) and favicon.svg next to index.html, then lists what the page's <head> still lacks.
Needs Playwright, like check.py.
"""
import argparse, json, re, sys
from pathlib import Path
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("Playwright is missing. Run: pip install playwright && python3 -m playwright install chromium")
a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument("index"); a.add_argument("--step", default=""); a.add_argument("--mode", default=""); a.add_argument("--state", default="{}"); a = a.parse_args()
page = Path(a.index).resolve(); state = json.loads(a.state)
if not page.is_file(): sys.exit(f"{page} does not exist. Pass the path of the app's index.html.")
# only the stage and the name: panels are unreadable at the size a chat app shows this picture
CARD = """.diorama[data-layout] { display: block !important; padding: 0 !important; } .diorama > :not(.stage):not(.brand) { display: none !important; }
.stage { position: absolute !important; inset: 0; border: 0 !important; border-radius: 0 !important; } .stage > :is(.metrics, .play-ctl, .viewbar, .legend) { display: none !important; }
.stage .stage-host { inset: 150px 0 0 0 !important; height: 480px !important; } .brand { position: absolute !important; z-index: 9; inset: 34px 0 auto 48px; } .brand .decor { display: none; } .brand-mark svg { width: 100px !important; height: 100px !important; } .brand h1 { font-size: 60px !important; } .brand p { display: block !important; font-size: 28px !important; }"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1200, "height": 630}, reduced_motion="reduce")
    pg.goto(page.as_uri() + (f"?mode={a.mode}" if a.mode else "") + (f"#/{a.step}" if a.step else "")); pg.wait_for_selector(".stage-labels"); pg.wait_for_timeout(700)
    pg.add_style_tag(content=CARD); pg.evaluate("s => { app.setState(s); app.stage.padTop = 20; app.stage.refit(); }", state); pg.wait_for_timeout(1300)
    pg.screenshot(path=page.parent / "og.png")
    # colours are CSS variables, which a separate file cannot see: write the values in
    svg = pg.evaluate("""() => { const s = document.querySelector('.brand-mark svg'); if (!s) return ''; const c = s.cloneNode(true), A = [...s.querySelectorAll('*')], B = [...c.querySelectorAll('*')];
      A.forEach((n, i) => { const g = getComputedStyle(n), o = B[i]; o.removeAttribute('style'); o.removeAttribute('class'); for (const k of ['fill', 'stroke', 'stroke-width', 'opacity', 'stroke-linejoin', 'stroke-linecap']) o.setAttribute(k, g.getPropertyValue(k)); });
      c.removeAttribute('class'); c.removeAttribute('style'); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); return new XMLSerializer().serializeToString(c); }""")
    b.close()
if svg: (page.parent / "favicon.svg").write_text(svg, encoding="utf-8")
print(f"wrote {page.parent / 'og.png'}" + (" and favicon.svg" if svg else "; no favicon, because brand.mark is not set"))
html = page.read_text(encoding="utf-8")
for what, rx in {"description": r'name="description"', "og:title": r'property="og:title"', "og:description": r'property="og:description"', "og:image": r'property="og:image"', "twitter:card": r'name="twitter:card"', "icon link": r'rel="icon"'}.items():
    if not re.search(rx, html): print(f"missing in <head>: {what}")
m = re.search(r'property="og:image"\s+content="([^"]*)"', html)
if m and not m.group(1).startswith("https://"): print("og:image must be a full https:// address before chat apps show it; set it once the site has one")
