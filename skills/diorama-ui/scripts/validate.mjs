#!/usr/bin/env node
// Checks a Diorama app without a browser: node validate.mjs path/to/index.html
// Loads the page's scripts in order (skipping the DOM-only engine files), captures the mount() config,
// then checks themes, contrast, every step's scene, controls, and what react()/tick() return at their extremes.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const page = path.resolve(process.argv[2] || 'index.html');
if (!fs.existsSync(page)) { console.error(`No file at ${page}. Pass the path to the app's index.html.`); process.exit(2); }
const errors = [], warns = [], E = (m) => errors.push(m), W = (m) => warns.push(m);
const html = fs.readFileSync(page, 'utf8'), dir = path.dirname(page); let cfg;
const stub = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : stub), apply: () => stub, construct: () => stub, set: () => true });
const win = { console, URLSearchParams, setTimeout: () => 0, document: stub, location: { search: '', hash: '' }, localStorage: { getItem: () => null, setItem() {} } }; win.window = win; win.globalThis = win;
const ctx = vm.createContext(win);
for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/type="(importmap|application)/.test(m[1])) continue;
  const src = (m[1].match(/src="([^"]+)"/) || [])[1];
  if (src && (/^https?:/.test(src) || /(stage|app|stage-three|three[\w.]*)\.js$/.test(src))) continue;
  const f = src ? path.join(dir, src) : null;
  if (f && !fs.existsSync(f)) { E(`index.html loads "${src}", but that file does not exist.`); continue; }
  if (!src || /core\.js$/.test(src)) ctx.Diorama && (ctx.Diorama.mount = (_, c) => (cfg = c));
  let code = f ? fs.readFileSync(f, 'utf8') : m[2]; if (/type="module"/.test(m[1])) code = code.replace(/^\s*import .*$/gm, '').replace(/\bawait\b/g, '');
  try { vm.runInContext(code, ctx, { filename: src || 'inline script' }); } catch (e) { E(`${src || 'inline script'} threw: ${e.message}`); }
  if (ctx.Diorama && !cfg) ctx.Diorama.mount = (_, c) => (cfg = c);
}
const D = ctx.Diorama; if (!D || !cfg) { console.error('Diorama.mount() was never reached.\n' + errors.join('\n')); process.exit(1); }

/* themes */
const lum = (h) => { const n = h.replace('#', ''), x = n.length === 3 ? [...n].map((c) => c + c).join('') : n; const [r, g, b] = [0, 2, 4].map((i) => { const v = parseInt(x.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const NEED = 'paper card ink muted line primary onPrimary accent good warn bad floor grid'.split(' '), SCENE = 'ink primary accent stone wall roof wood metal machine screen glass light leaf cloud skin hair wire hot good bad neutral'.split(' ');
const ids = cfg.themes || Object.keys(D.themes); if (!ids.length) E('No themes are loaded.');
for (const id of ids) {
  const t = D.themes[id]; if (!t) { E(`mount() lists theme "${id}", which is not loaded.`); continue; }
  if (!t.name) E(`theme ${id}: missing "name".`); if (!t.fonts || !t.fonts.display || !t.fonts.body) E(`theme ${id}: fonts.display and fonts.body are required.`);
  for (const [mode, m] of Object.entries(t.modes || {})) {
    const at = `theme ${id}/${mode}`, sc = { ...t.scene, ...m.scene };
    NEED.filter((k) => !m[k]).forEach((k) => E(`${at}: missing token "${k}".`)); SCENE.filter((k) => !sc[k]).forEach((k) => E(`${at}: missing scene colour "${k}".`));
    if (t.topping && !sc[t.topping.c] && !/^#/.test(t.topping.c)) E(`${at}: topping colour "${t.topping.c}" is not a scene colour.`);
    const pair = (a, b, min, why) => { if (/^#/.test(m[a] || '') && /^#/.test(m[b] || '')) { const r = cr(m[a], m[b]); if (r < min) E(`${at}: ${a} on ${b} is ${r.toFixed(2)}:1, needs ${min}:1 (${why}).`); } };
    pair('ink', 'card', 7, 'body text'); pair('ink', 'paper', 7, 'lesson head'); pair('muted', 'card', 4.5, 'small text'); pair('muted', 'paper', 4.5, 'summary'); pair('onPrimary', 'primary', 4.5, 'buttons'); if (m.title) pair('title', 'card', 4.5, 'headings'); if (m.rail) pair('onRail', 'rail', 4.5, 'side rail'); pair('muted', 'floor', 4.5, 'legend'); pair(m.focus ? 'focus' : 'primary', 'card', 3, 'focus ring; set a "focus" token if primary is pale'); pair(m.link ? 'link' : 'ink', 'floor', 3, 'links'); pair(m.label ? 'label' : 'ink', 'floor', 3, 'label outline');
  }
}
/* lessons */
let skipped = false; const lessons = cfg.lessons || D.lessons, seen = new Set(); const words = (s) => String(s).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
if (!lessons.length) E('No lessons are loaded.');
if (lessons.length > 1 && cfg.id == null) W('mount() has no "id"; two apps on one origin would share saved progress.');
for (const L of lessons) {
  const at0 = `lesson ${L.id}`; if (!/^[a-z0-9-]+$/.test(L.id || '')) E(`${at0}: id must be lowercase words joined by hyphens (it is used in links).`); if (seen.has(L.id)) E(`${at0}: duplicate id.`); seen.add(L.id);
  if (!L.title || !(L.steps || []).length) { E(`${at0}: needs a title and at least one step.`); continue; }
  if (L.icon && !D.props[L.icon]) E(`${at0}: icon "${L.icon}" is not a prop.`);
  const mids = new Set((L.metrics || []).map((m) => m.id)); (L.legend || []).forEach((g) => D.packets[g.kind] || E(`${at0}: legend kind "${g.kind}" is not a packet.`));
  (L.goals || []).forEach((g) => (g.step >= 1 && g.step <= L.steps.length) || E(`${at0}: goal "${g.text}" points at step ${g.step}, which does not exist.`));
  // states to try: the default, then each control at each extreme
  const base = { ...(L.state || {}) }, states = [['default', base]];
  for (const c of L.controls || []) { if (c.type !== 'button' && !(c.id in base)) E(`${at0}: control "${c.id}" has no starting value in state.`);
    if (c.type === 'slider') { states.push([`${c.id}=${c.min}`, { ...base, [c.id]: c.min }], [`${c.id}=${c.max}`, { ...base, [c.id]: c.max }]); if (base[c.id] < c.min || base[c.id] > c.max) E(`${at0}: "${c.id}" starts outside its slider range.`); }
    else if (c.type === 'choice') c.options.forEach((o) => states.push([`${c.id}=${o.v}`, { ...base, [c.id]: o.v }])); else if (c.type === 'button') states.push([`${c.id} pressed`, { ...base, ...(typeof c.set === 'function' ? c.set(base) : c.set) }]); else if (['toggle', 'hold'].includes(c.type)) states.push([`${c.id}=${!base[c.id]}`, { ...base, [c.id]: !base[c.id] }]); else E(`${at0}: control "${c.id}" has unknown type "${c.type}".`); }
  // raw link and flow references, before fold() quietly drops broken ones
  const E0 = new Set(), L0 = new Set(), labelled = new Set();
  L.steps.forEach((s, i) => { const at = `${at0} step ${i + 1}`, sc = s.scene || {};
    if (!s.title) E(`${at}: missing title.`); const n = words([].concat(s.body || []).join(' ')); if (n > 90) W(`${at}: ${n} words of body text; aim for under 60 so the panel does not scroll.`); if (words(s.short || s.title) > 3) W(`${at}: timeline label "${s.short || s.title}" is long; add a one- or two-word "short".`);
    Object.entries(sc.entities || {}).forEach(([id, v]) => { if (v === null) return E0.delete(id); if (!E0.has(id)) { if (!v.prop) E(`${at}: entity "${id}" is new but has no prop.`); if (!Array.isArray(v.at)) E(`${at}: entity "${id}" is new but has no at:[x,y].`); } if (v.prop && !D.props[v.prop]) E(`${at}: entity "${id}" uses unknown prop "${v.prop}".`); E0.add(id); });
    Object.entries(sc.links || {}).forEach(([id, v]) => { if (v === null) return L0.delete(id); for (const e of ['from', 'to']) if ((!L0.has(id) || v[e]) && !E0.has(v[e])) E(`${at}: link "${id}" ${e} "${v[e]}" is not on the stage.`); L0.add(id); });
    Object.entries(sc.flows || {}).forEach(([id, v]) => { if (!v) return; (v.route || []).forEach((r) => L0.has(r.replace(/^-/, '')) || E(`${at}: flow "${id}" uses link "${r}", which is not on the stage.`)); if (v.kind && !D.packets[v.kind] && !D.props[v.kind]) E(`${at}: flow "${id}" kind "${v.kind}" is neither a packet nor a prop.`); });
    Object.entries(sc.entities || {}).forEach(([id, v]) => { if (v && v.label) labelled.add(id); if (v && v.act) for (const [kind, key] of Object.entries(v.act)) { if (!['hold', 'toggle', 'tap'].includes(kind)) E(`${at}: entity "${id}" act "${kind}" must be hold, toggle or tap.`); else if (typeof key === 'string' && !(key in (L.state || {}))) E(`${at}: entity "${id}" acts on state.${key}, which has no starting value.`); if (!labelled.has(id)) W(`${at}: "${id}" can be clicked but has no label, so keyboard users cannot reach it.`); } });
    Object.keys(s.metrics || {}).forEach((k) => mids.has(k) || E(`${at}: metric "${k}" is not declared in lesson.metrics.`)); });
  if (errors.length) { skipped = true; continue; }
  for (let i = 0; i < L.steps.length; i++) for (const [name, raw] of states) {
    const st0 = name === 'default' ? Object.assign({}, raw, ...L.steps.slice(0, i + 1).map((s) => s.set || {})) : raw;
    const at = `${at0} step ${i + 1} (${name})`; let st = st0, sc;
    try { if (L.tick) for (let k = 0; k < 200; k++) st = { ...st, ...L.tick(st, 0.05, i) }; } catch (e) { E(`${at}: tick() threw ${e.message}`); continue; }
    for (const [k, v] of Object.entries(st)) if (typeof v === 'number' && !Number.isFinite(v)) E(`${at}: tick() made state.${k} ${v}.`);
    try { sc = D.fold(L, i, st); } catch (e) { E(`${at}: react() threw ${e.message}`); continue; }
    for (const [k, v] of Object.entries(sc.metrics)) if (v != null && /NaN|undefined|Infinity/.test(typeof v === 'object' ? JSON.stringify(v) + String(v.v) : String(v))) E(`${at}: metric "${k}" shows ${JSON.stringify(v)}.`);
    for (const [k, f] of Object.entries(sc.flows)) { if (f.rate != null && !(f.rate >= 0 && f.rate < 8)) E(`${at}: flow "${k}" rate is ${f.rate}; keep it between 0 and 8 packets a second.`); f.route.forEach((r, j) => { if (!j) return; const end = (q, tail) => { const l = sc.links[q.replace('-', '')]; return (q[0] === '-') === tail ? l.from : l.to; }; if (end(f.route[j - 1], true) !== end(r, false)) E(`${at}: flow "${k}" jumps between "${f.route[j - 1]}" and "${r}"; they do not share an entity.`); }); }
    const dr = {};
    for (const [k, e] of Object.entries(sc.entities)) for (const id of ids) { try { const r = D.draw(e.prop, e, D.themes[id]); dr[k] = r; if (/NaN|undefined/.test(r.svg)) E(`${at}: prop "${e.prop}" (${k}) drew NaN or undefined in theme ${id}.`); } catch (x) { E(`${at}: prop "${e.prop}" (${k}) threw ${x.message}`); } }
    if (name === 'default') { const l = Object.entries(sc.entities); l.forEach(([a, x], p) => l.slice(p + 1).forEach(([b, y]) => { if (!dr[a] || !dr[b] || (x.at[2] || 0) > 1 || (y.at[2] || 0) > 1) return; const m = Math.max(Math.abs(x.at[0] - y.at[0]), Math.abs(x.at[1] - y.at[1])), need = dr[a].foot + dr[b].foot; if (m < need * 0.85) W(`${at}: "${a}" and "${b}" overlap; they are ${m.toFixed(1)} tiles apart and need about ${need.toFixed(1)}.`); })); }
  }
}
/* style guide: references/style-guide.md */
const styles = [], ST = (m) => styles.push(m), scene = new Set(Object.values(D.themes).flatMap((t) => [t, ...Object.values(t.modes || {})].flatMap((x) => Object.keys(x.scene || {})))), themeTokens = new Set(Object.values(D.themes).flatMap((t) => Object.values(t.modes || {}).flatMap(Object.keys)));
for (const [name, fn] of Object.entries(D.props)) {
  const calls = [], raw = []; let kit;
  kit = new Proxy({}, { get: (_, m) => (m === 'o' ? { push: () => raw.push(1) } : m === 'p' ? () => [0, 0] : m === 't' || m === 'theme' ? {} : typeof m === 'symbol' ? undefined : (...a) => { if (m === 'anim') a[1] && a[1](kit); else calls.push([m, a.filter((v) => v && typeof v === 'object' && !Array.isArray(v)).pop() || {}]); return kit; }) });
  try { fn(kit, {}); } catch { continue; } // props that read engine internals are only checked by drawing them
  for (const c of new Set(calls.flatMap(([, o]) => [o.c, o.wall, o.line]).filter((v) => typeof v === 'string'))) { if (/^(#|rgb|hsl)/.test(c)) ST(`prop "${name}" uses the fixed colour ${c}; it will not follow the theme. Use a scene colour name.`); else if (!scene.has(c) && !themeTokens.has(c)) E(`prop "${name}" uses colour "${c}", which no theme defines.`); }
  if (calls.some(([, o]) => o.c === 'bad')) ST(`prop "${name}" shows red in its resting state. Red means something is wrong; use "neutral" for off and "hot" for heat.`);
  const low = calls.filter(([m, o]) => ['box', 'cyl'].includes(m) && !(o.z > 0)); if (low.length && !low.some(([, o]) => (o.h ?? 1) >= 0.1 && (o.h ?? 1) <= 0.3)) ST(`prop "${name}" stands on the floor without a base; start with a "stone" box or cylinder 0.2 high.`);
  if (calls.length > 60) ST(`prop "${name}" has ${calls.length} parts; aim for under 40 so it reads at a glance.`);
}
for (const id of ids) for (const [mode, m] of Object.entries(D.themes[id]?.modes || {})) { const sc = { ...D.themes[id].scene, ...m.scene }; for (const [a, b] of [['hot', 'bad'], ['good', 'bad'], ['neutral', 'bad']]) if (sc[a] && sc[a] === sc[b]) ST(`theme ${id}/${mode}: scene colours "${a}" and "${b}" are the same, so a state cannot be told apart.`); }
const TYPE = [11, 12, 13, 14, 16, 20, 28], SPACE = [0, 2, 4, 6, 8, 12, 16, 20, 24, 32];
for (const m of html.matchAll(/<link rel="stylesheet" href="(?!https?:)([^"]+)">/g)) {
  const f = path.join(dir, m[1]); if (!fs.existsSync(f)) { E(`index.html loads "${m[1]}", but that file does not exist.`); continue; }
  const css = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), bad = (list, why) => { const u = [...new Set(list)]; if (u.length) ST(`${m[1]}: ${u.slice(0, 6).join(', ')}${u.length > 6 ? ' …' : ''} ${why}`); };
  const px = (re, ok) => [...css.matchAll(re)].flatMap((x) => [...x[1].matchAll(/(?<![\w.(-])(\d+(?:\.\d+)?)px/g)].map((y) => +y[1])).filter((v) => !ok.includes(v)).map((v) => v + 'px');
  bad(px(/[\s{;]font(?:-size)?:([^;}]+)/g, TYPE), 'is not a text size; use --t-xs to --t-3xl.'); bad(px(/[\s{;](?:gap|(?:row|column)-gap|padding[\w-]*|margin[\w-]*):([^;}]+)/g, SPACE), 'is not on the spacing scale (2 4 6 8 12 16 20 24 32).');
  bad(px(/border-radius:([^;}]+)/g, []), 'is a fixed corner; use --r-s, --r-m, --radius, --btn-r or --r-full.'); bad([...css.matchAll(/#[0-9a-f]{3,8}\b(?=[^{}]*[;}])/gi)].map((x) => x[0]), 'is a fixed colour; use a theme variable.');
}
const uniq = (a) => [...new Set(a)]; uniq(errors).forEach((m) => console.log('ERROR  ' + m)); uniq(warns).forEach((m) => console.log('warn   ' + m));
uniq(styles).forEach((m) => console.log('style  ' + m));
if (skipped) console.log('note   the steps were not simulated, because of the errors above. Fix them and run this again; more may appear.');
console.log(`${uniq(errors).length} errors, ${uniq(warns).length} warnings, ${uniq(styles).length} style notes. ${lessons.length} lessons, ${lessons.reduce((n, l) => n + (l.steps || []).length, 0)} steps, ${ids.length} themes, ${Object.keys(D.props).length} props.`);
process.exit(errors.length ? 1 : 0);
