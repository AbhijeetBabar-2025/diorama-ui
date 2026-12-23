#!/usr/bin/env python3
"""Drive a Diorama app in headless Chromium and report what is broken.

  python3 check.py <index.html | http://...> [out_dir]

Visits every lesson step in every theme, mode and size, saves one screenshot per theme and size,
every step (steps/, sheet-*.png) and every control at its limits (poked/, poked-*.png),
and checks: console errors, sideways overflow, labels covering each other, text cut off in buttons,
controls that change nothing, keyboard steps, deep links, pause, and reduced motion.
Needs Playwright: pip install playwright && python3 -m playwright install chromium
"""
import os, subprocess, sys
from pathlib import Path
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("Playwright is missing. Run: pip install playwright && python3 -m playwright install chromium")
if len(sys.argv) < 2:
    sys.exit(__doc__)
arg = sys.argv[1]
base = arg if "://" in arg else Path(arg).resolve().as_uri()
out = Path(sys.argv[2] if len(sys.argv) > 2 else "shots"); out.mkdir(parents=True, exist_ok=True)
SIZES = {"desktop": (1440, 860), "laptop": (1100, 720), "phone": (390, 844)}
# Five independent parts, each in its own browser, run side by side.
PART = os.environ.get("DIORAMA_PART")
if not PART:
    runs = [subprocess.Popen([sys.executable, *sys.argv], env={**os.environ, "DIORAMA_PART": x}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for x in [*SIZES, "behaviour", "poked"]]
    text = [r.communicate()[0] for r in runs]; print("".join(text), end="")
    n = sum(t.count("FAIL  ") for t in text); crashed = any(r.returncode not in (0, 1) or "Traceback" in t for r, t in zip(runs, text))
    print(f"{n} problems{' and a crashed run, see above' if crashed else ''}. Screenshots in {out}/ - look at them; this script cannot judge taste.")
    sys.exit(1 if n or crashed else 0)
bad = []
def fail(m):
    if m not in bad: bad.append(m); print("FAIL  " + m)

LAYOUT = """() => { const r=[], W=document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) r.push('page scrolls sideways');
  const L=[...document.querySelectorAll('.stage-labels .lab')].filter(n=>!n.hidden && n.offsetWidth).map(n=>[n.textContent, n.getBoundingClientRect()]);
  L.forEach(([a,p],i)=>L.slice(i+1).forEach(([b,q])=>{ const w=Math.min(p.right,q.right)-Math.max(p.left,q.left), h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top); if(w>6&&h>6) r.push(`labels "${a}" and "${b}" overlap`); }));
  const hud=[...document.querySelectorAll('.metric,.play-ctl .btn,.viewbar')].map(n=>n.getBoundingClientRect());
  L.forEach(([a,p])=>hud.forEach(q=>{ const w=Math.min(p.right,q.right)-Math.max(p.left,q.left), h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top); if(w>8&&h>8) r.push(`label "${a}" sits under a stage control`); }));
  document.querySelectorAll('.btn,.tabs button,.pills span,.brand h1').forEach(n=>{ if(n.offsetWidth && n.scrollWidth>n.clientWidth+2) r.push(`text cut off in "${n.textContent.trim().slice(0,40)}"`); });
  const E=[...document.querySelectorAll('.ents > .ent:not(.is-out)')].map(n=>n.getBoundingClientRect());
  E.forEach(p=>hud.forEach(q=>{ const w=Math.min(p.right,q.right)-Math.max(p.left,q.left), h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top); if(w>0&&h>0&&w*h>p.width*p.height*.4) r.push('a stage control covers most of an object'); }));
  const s=document.querySelector('.stage').getBoundingClientRect(); if(s.height<220) r.push(`stage is only ${Math.round(s.height)}px tall`);
  return r; }"""

# a label or tag that lands on a different object reads as that object's name
ON_TOP = """() => { const r=[], S=app.stage; if(!S.ents) return r; for (const e of S.ents.values()) for (const n of [e.lab, e.top]) { if(!n || n.hidden || !n.offsetWidth) continue; const b=n.getBoundingClientRect(), on=(u,v)=>{ const o=document.elementsFromPoint(b.left+b.width*u, b.top+b.height*v).map(x=>x.closest('.ent')).find(Boolean); return !!o && o!==e.node; }; if(on(.5,.5) || on(.5,.15) && on(.5,.85) || on(.12,.5) && on(.88,.5)) r.push(`"${n.textContent.trim()}" (${e.id}) sits on top of another object; move one of them, or put the tall one at the back`); } return r; }"""

# what a reader can do in this step: [description, state] for both ends of a slider, every option, a toggle flipped, a button pressed once and six times
POKES = """([l, s]) => { const L=Diorama.lessons.find(x=>x.id===l), S=app.state, out=[]; for (const c of (L.controls||[]).filter(c=>!c.steps||c.steps.includes(s))) {
  if (c.type==='slider') out.push([`${c.id}=${c.min}`,{[c.id]:c.min}],[`${c.id}=${c.max}`,{[c.id]:c.max}]);
  else if (c.type==='choice') c.options.forEach(o=>out.push([`${c.id}=${o.v}`,{[c.id]:o.v}]));
  else if (c.type==='button') { let t={...S}; for (let i=1;i<=6;i++) { t={...t,...(typeof c.set==='function'?c.set(t):c.set)}; if (i===1||i===6&&typeof c.set==='function') out.push([`${c.id} pressed ${i}x`,{...t}]); } }
  else out.push([`${c.id} on`,{[c.id]:!S[c.id]}]); } return out; }"""
SETTLE = """([l, s, st]) => { const L=Diorama.lessons.find(x=>x.id===l); app.pause(); if (L.tick) for (let i=0;i<1200;i++) { const p=L.tick(st,.05,s-1); if(!p) break; st={...st,...p}; } app.setState(st); }"""
def contact(pg, items, name, per, cols):                          # contact sheets, large enough to judge
    for old in out.glob(f"{name}-*.png"): old.unlink()
    pg.set_viewport_size({"width": 1960, "height": 600})
    for i in range(0, len(items), per):
        html = out / f"{name}.html"; html.write_text(f'<meta charset="utf-8"><body style="margin:4px;display:grid;grid-template-columns:repeat({cols},1fr);gap:6px;font:16px sans-serif">' + "".join(f'<figure style="margin:0"><img src="{f.relative_to(out).as_posix()}" style="width:100%;display:block"><figcaption>{t}</figcaption></figure>' for f, t in items[i:i + per]), encoding="utf-8")
        pg.goto(html.resolve().as_uri()); pg.screenshot(path=out / f"{name}-{i // per + 1}.png", full_page=True); html.unlink()

with sync_playwright() as p:
    br = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
    def page(size, **kw):
        w, h = SIZES[size]; c = br.new_context(viewport={"width": w, "height": h}, has_touch=size == "phone", **kw); pg = c.new_page()
        pg.on("console", lambda m: m.type == "error" and "fonts.g" not in m.text and "ERR_" not in m.text and fail("console: " + m.text[:260])); pg.on("pageerror", lambda e: fail("page error: " + str(e)[:260])); return pg
    pg = page("desktop"); pg.goto(base); pg.wait_for_selector(".stage-labels")
    if not pg.evaluate("!!window.app"): sys.exit("window.app is not set. Assign the result: window.app = Diorama.mount(...)")
    themes = pg.evaluate("[...document.querySelectorAll('.menu [data-t]')].map(b=>[b.dataset.t, Object.keys(Diorama.themes[b.dataset.t].modes)])")
    lessons = pg.evaluate("[...document.querySelectorAll('.tree a')].map(a=>a.getAttribute('href').split('/')[1])"); steps = {}
    for l in lessons:
        pg.evaluate("id => app.go(id)", l); pg.wait_for_timeout(80); steps[l] = pg.locator(".time ol li").count()
    pg.context.close()
    for size in [PART] if PART in SIZES else []:
        pg = page(size); pg.goto(base); pg.wait_for_selector(".stage-labels")
        for t, modes in themes:
            for m in modes:
                pg.evaluate("([t,m]) => app.setTheme(t,m)", [t, m]); every = m == modes[0]
                for l in lessons:
                    for s in range(1, steps[l] + 1) if every else [steps[l]]:
                        pg.evaluate("([l,s]) => app.go(l,s)", [l, s]); pg.wait_for_timeout(420)
                        for r in pg.evaluate(LAYOUT): fail(f"{size} {t}/{m} {l} step {s}: {r}")
                pg.evaluate("([l,s]) => app.go(l,s)", [lessons[0], steps[lessons[0]]]); pg.wait_for_timeout(1100); pg.screenshot(path=out / f"{size}-{t}-{m}.png")
        pg.context.close()
    if PART == "desktop":                                         # one picture of every step, plus what a script can see in them
        pg = page(PART); pg.goto(base); pg.wait_for_selector(".stage-labels"); (out / "steps").mkdir(exist_ok=True)
        for l in lessons:
            for s in range(1, steps[l] + 1):
                pg.evaluate("([l,s]) => app.go(l,s)", [l, s]); pg.wait_for_timeout(1300); pg.screenshot(path=out / "steps" / f"{l}-{s}.png")
                if pg.evaluate("(() => { const b=document.querySelector('.guide-body'), c=[...document.querySelectorAll('.play .ctl')].pop(); return !!c && c.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 4; })()"): print(f"warn  {l} step {s}: the last control is below the fold of the panel; shorten the text or show fewer controls")
                if pg.evaluate("(() => { const b=document.querySelector('.guide-body'), c=b.querySelector('.callout'); return !!c && c.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 4; })()"): print(f"warn  {l} step {s}: the note at the end is cut off below the fold; shorten the text, and put anything every reader must see in the mount option `note`")
                for r in pg.evaluate(ON_TOP): print(f"warn  {l} step {s}: {r}")
        pg.context.close()
        pg = page(PART); contact(pg, [(out / "steps" / f"{l}-{s}.png", f"{l}-{s}") for l in lessons for s in range(1, steps[l] + 1)], "sheet", 6, 2); pg.context.close()
    if PART == "poked":                                           # the scene after the reader has acted: every control at both ends, simulations run to rest
        pg = page("desktop"); pg.goto(base); pg.wait_for_selector(".stage-labels"); (out / "poked").mkdir(exist_ok=True); shots = []
        for l in lessons:
            for s in range(1, steps[l] + 1):
                pg.evaluate("([l,s]) => app.go(l,s)", [l, s]); pg.wait_for_timeout(60); start = pg.evaluate("app.state")
                for i, (what, patch) in enumerate(pg.evaluate(POKES, [l, s])):
                    pg.evaluate(SETTLE, [l, s, {**start, **patch}]); pg.wait_for_timeout(330)
                    for r in pg.evaluate(LAYOUT): fail(f"{l} step {s} with {what}: {r}")
                    for r in pg.evaluate(ON_TOP): print(f"warn  {l} step {s} with {what}: {r}")
                    f = out / "poked" / f"{l}-{s}-{i + 1}.png"; pg.locator(".stage").screenshot(path=f); shots.append((f, f"{l} {s}: {what}"))
        contact(pg, shots, "poked", 12, 3); pg.context.close()
    if PART != "behaviour": br.close(); sys.exit(1 if bad else 0)
    pg = page("desktop"); pg.goto(base); pg.wait_for_selector(".stage-labels")
    for l in lessons:                                             # behaviour
        n = steps[l]; pg.evaluate("([l]) => app.go(l,1)", [l]); pg.wait_for_timeout(150)
        for i in range(2, n + 1):
            pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(80)
            if pg.evaluate("location.hash") != f"#/{l}/{i}": fail(f"{l}: right arrow did not reach step {i}")
        ctl = {}
        for s in range(1, n + 1):
            pg.evaluate("([l,s]) => app.go(l,s)", [l, s]); pg.wait_for_timeout(120); pg.evaluate("app.pause()")
            for c in pg.evaluate("[...new Set([...document.querySelectorAll('.play [data-c]')].map(n=>n.dataset.c))]"):
                q = pg.locator(f'.play [data-c="{c}"]'); snap = lambda: pg.evaluate("JSON.stringify(app.scene)"); before, hit = snap(), False
                if q.first.get_attribute("type") == "range":
                    for k in ("Home", "End"): q.first.press(k); hit = hit or snap() != before
                else:
                    for i in range(q.count()):
                        q.nth(i).dispatch_event("pointerdown", {"button": 0}); hit = hit or snap() != before; q.nth(i).dispatch_event("pointerup"); q.nth(i).click(); hit = hit or snap() != before
                ctl[c] = ctl.get(c) or hit
        for c, ok in ctl.items():
            if not ok: fail(f'{l}: control "{c}" changes nothing on the stage in any step')
        pg.evaluate("app.play()")
    moving = "() => new Promise(r => { const f=()=>[...document.querySelectorAll('.packet,.pk3')].map(n=>n.getAttribute('transform')||n.style.transform).join('|'); const a=f(); setTimeout(()=>r([a.length>0, a!==f()]),400); })"
    l, n = lessons[0], steps[lessons[0]]; pg.evaluate("([l,n]) => app.go(l,n)", [l, n]); pg.wait_for_timeout(1800)
    any_, mv = pg.evaluate(moving)
    if not any_: print("note  no packets seen on the last step of the first lesson. Fine if it has no flows; if it has, raise rate or lower speed on short links")
    pg.evaluate("app.pause()"); pg.wait_for_timeout(60)
    if any_ and pg.evaluate(moving)[1]: fail("pause does not stop the packets")
    pg.context.close(); pg = page("desktop", reduced_motion="reduce"); pg.goto(base + f"#/{l}/{n}"); pg.wait_for_selector(".stage-labels"); pg.wait_for_timeout(500)
    if pg.evaluate("location.hash") != f"#/{l}/{n}" or f"{n}" not in pg.locator(".time .is-now").inner_text() and n > 1: fail("deep link did not open its step")
    if pg.evaluate(moving)[1]: fail("packets move although the reader asked for reduced motion")
    if pg.evaluate("document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).length"): fail("a looping animation runs although the reader asked for reduced motion")
    if pg.evaluate("Diorama.lessons.some(l => l.tick)"):
        pg.evaluate("id => app.go(id, 9)", pg.evaluate("Diorama.lessons.find(l => l.tick).id")); pg.wait_for_timeout(100); a = pg.evaluate("JSON.stringify(app.state)"); pg.wait_for_timeout(900)
        if pg.evaluate("JSON.stringify(app.state)") == a: print("note  a lesson with tick() does not advance under reduced motion; fine only if it had already settled")
    br.close()
print(f"checked {len(lessons)} lessons, {sum(steps.values())} steps, {len(themes)} themes")
sys.exit(1 if bad else 0)
