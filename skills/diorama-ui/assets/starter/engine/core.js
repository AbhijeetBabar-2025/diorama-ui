/* Diorama core: registries, scene folding, isometric projection and the SVG drawing kit.
   No DOM access here, so scripts/validate.mjs can run this file in Node. */
(function (g) {
  const D = (g.Diorama = g.Diorama || {});
  D.themes = {}; D.props = {}; D.packets = {}; D.lessons = [];
  D.theme = (id, def) => (D.themes[id] = { id, ...def });
  D.prop = (id, fn) => (D.props[id] = fn);
  D.packet = (id, svg) => (D.packets[id] = svg);
  D.lesson = (def) => (D.lessons.push(def), def);
  D.esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  /* ---------- scene folding: steps are patches, the scene is their sum ---------- */
  const KEYS = ['entities', 'links', 'flows'];
  function mergeInto(acc, patch, onlyExisting) {
    for (const k of KEYS) for (const [id, v] of Object.entries((patch && patch[k]) || {})) {
      if (v === null) delete acc[k][id];
      else if (acc[k][id]) acc[k][id] = { ...acc[k][id], ...v };
      else if (!onlyExisting) acc[k][id] = { ...v };
    }
    Object.assign(acc.metrics, (patch && patch.metrics) || {});
  }
  D.fold = function (lesson, step, state) {
    const acc = { entities: {}, links: {}, flows: {}, metrics: {} };
    lesson.steps.slice(0, step + 1).forEach((s) => mergeInto(acc, { ...(s.scene || {}), metrics: s.metrics }));
    // react() may only adjust what the steps have already introduced
    if (lesson.react) mergeInto(acc, lesson.react(state || lesson.state || {}, step, acc) || {}, true);
    for (const [id, l] of Object.entries(acc.links)) if (!acc.entities[l.from] || !acc.entities[l.to]) delete acc.links[id];
    for (const [id, f] of Object.entries(acc.flows)) if (!f.route.every((r) => acc.links[r.replace(/^-/, '')])) delete acc.flows[id];
    return acc;
  };
  D.changes = function (lesson, i) {
    if (lesson.steps[i].changes) return lesson.steps[i].changes;
    if (!i) return [];
    const a = D.fold(lesson, i - 1).entities, b = D.fold(lesson, i).entities;
    const name = (e, id) => e.label || id;
    return [...Object.keys(b).filter((k) => !a[k]).map((k) => '+ ' + name(b[k], k)),
      ...Object.keys(a).filter((k) => !b[k]).map((k) => '- ' + name(a[k], k))];
  };

  /* ---------- link geometry in world units (shared by both renderers) ---------- */
  D.linkPoints = function (l, A, B) { // A, B: {pos:[x,y,z], foot}
    let pts = [A.pos.slice(0, 2)];
    if (l.via) pts.push(...l.via);
    else if (l.bend === 'x') pts.push([B.pos[0], A.pos[1]]);
    else if (l.bend === 'y') pts.push([A.pos[0], B.pos[1]]);
    pts.push(B.pos.slice(0, 2));
    pts = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01);
    if (pts.length < 2) return [[...pts[0], 0], [...pts[0], 0]];
    const clip = (p, q, foot, gap) => { // walk out of a square footprint
      const dx = q[0] - p[0], dy = q[1] - p[1], m = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
      const t = Math.min(0.48, (foot + gap) / m); return [p[0] + dx * t, p[1] + dy * t];
    };
    const n = pts.length, pipe = l.style === 'pipe', gap = pipe ? -0.1 : 0.3;
    const s = clip(pts[0], pts[1], A.foot, gap), e = clip(pts[n - 1], pts[n - 2], B.foot, gap);
    pts[0] = s; pts[n - 1] = e;
    const out = [pts[0]], R = 0.7; // round the corners by sampling a quadratic
    for (let i = 1; i < n - 1; i++) {
      const [p, c, q] = [pts[i - 1], pts[i], pts[i + 1]];
      const near = (o) => { const L = Math.hypot(o[0] - c[0], o[1] - c[1]), t = Math.min(R, L / 2) / (L || 1); return [c[0] + (o[0] - c[0]) * t, c[1] + (o[1] - c[1]) * t]; };
      const a = near(p), b = near(q);
      for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; out.push([0, 1].map((j) => u * u * a[j] + 2 * u * t * c[j] + t * t * b[j])); }
    }
    out.push(pts[n - 1]);
    return out.map((p) => [p[0], p[1], l.z || 0]);
  };
  D.measure = function (pts) {
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = acc[acc.length - 1];
    return { len, at(d) {
      d = Math.max(0, Math.min(len, d));
      let i = 1; while (i < acc.length - 1 && acc[i] < d) i++;
      const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
      return pts[i].map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * t);
    } };
  };

  /* ---------- projection ---------- */
  const CX = Math.cos(Math.PI / 6), U = 20;
  D.UNIT = U;
  D.iso = (x, y, z = 0) => [(x - y) * CX * U, ((x + y) * 0.5 - z) * U];

  /* ---------- the SVG kit. stage-three.js implements the same methods with meshes ----------
     Axes: +x runs down-right, +y down-left, z up. Visible faces: top, +x (right), +y (left).
     Draw back to front; there is no depth buffer inside a prop. */
  const f1 = (n) => Math.round(n * 10) / 10;
  const path = (ps, close = true) => 'M' + ps.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + (close ? 'Z' : '');
  function hull(ps) {
    ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    return [...half(ps), ...half(ps.reverse())];
  }
  const wave = (i) => 0.55 + 0.45 * Math.sin(i * 2.4 + 0.7); // deterministic, so redraws never flicker

  D.SvgKit = class {
    constructor(theme) { this.t = theme || {}; this.o = []; this.b = [1e9, 1e9, -1e9, -1e9]; this.foot = 0; }
    col(c = 'neutral') { return /^(#|rgb|hsl|var|color|none|ok)/.test(c) ? c : `var(--s-${c})`; }
    shade(c, p) { c = this.col(c); return !p ? c : `color-mix(in oklab, ${c}, ${p > 0 ? 'white' : 'black'} ${Math.abs(p)}%)`; }
    p(x, y, z = 0) {
      const q = D.iso(x, y, z), b = this.b;
      b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]);
      if (z < 0.3) this.foot = Math.max(this.foot, Math.abs(x), Math.abs(y));
      return q;
    }
    poly(ps, c, sh = 0, extra = '') { this.o.push(`<path class="k" d="${path(ps)}" style="fill:${this.shade(c, sh)}" ${extra}/>`); }
    line(ps, c, w, extra = '') { this.o.push(`<path d="${path(ps, false)}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${this.col(c)};stroke-width:${w}" ${extra}/>`); }

    box({ x = 0, y = 0, z = 0, w = 1, d = 1, h = 1, c, cap }) {
      const a = w / 2, b = d / 2, P = (i, j, k) => this.p(x + i * a, y + j * b, z + k * h);
      this.poly([P(-1, 1, 0), P(1, 1, 0), P(1, 1, 1), P(-1, 1, 1)], c);
      this.poly([P(1, 1, 0), P(1, -1, 0), P(1, -1, 1), P(1, 1, 1)], c, -18);
      this.poly([P(-1, 1, 1), P(1, 1, 1), P(1, -1, 1), P(-1, -1, 1)], c, 16);
      if (Math.min(w, d) > 0.7 && h > 0.25) this.line([P(-0.9, 0.93, 1), P(0.93, 0.93, 1), P(0.93, -0.9, 1)], '#ffffff', 1.1, 'opacity=".45"');
      if (cap) this.drape({ x, y, z: z + h, w, d });
      return this;
    }
    cyl({ x = 0, y = 0, z = 0, r = 0.5, r2 = r, h = 1, c, cap, axis = 'z' }) {
      if (axis !== 'z') { // lying down: centred on x,y,z, h long, r2 at the end facing the reader
        const end = (rr, o) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2, u = rr * Math.cos(t), v = rr * Math.sin(t); return axis === 'x' ? this.p(x + o, y + u, z + v) : this.p(x + u, y + o, z + v); });
        const near = end(r2, h / 2); this.poly(hull([...end(r, -h / 2), ...near]), c, -4); this.poly(near, c, axis === 'x' ? -14 : 12); return this;
      }
      const ring = (rr, zz) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return this.p(x + rr * Math.cos(t), y + rr * Math.sin(t), zz); });
      const lo = ring(r, z), hi = ring(r2, z + h);
      this.poly(hull([...lo, ...hi]), c, -4);
      const mid = D.iso(x, y, z), top = D.iso(x, y, z + h), k = 1.2247 * U; // right-hand shade strip
      const s = (rr, o, t) => [o[0] + rr * k * t, o[1] + rr * 0.7071 * U * Math.sqrt(1 - t * t)];
      this.o.push(`<path d="${path([s(r, mid, 0.45), s(r, mid, 0.7), s(r, mid, 0.96), s(r2, top, 0.96), s(r2, top, 0.7), s(r2, top, 0.45)])}" fill="#000" opacity=".13"/>`);
      if (r2 > 0.05) this.poly(hi, c, 16);
      if (cap) this.drape({ x, y, z: z + h, r: r2 });
      return this;
    }
    ball({ x = 0, y = 0, z = 0, r = 0.5, c }) { // z = centre height
      const R = r * 1.2247 * U, q = D.iso(x, y, z), b = this.b;
      b[0] = Math.min(b[0], q[0] - R); b[1] = Math.min(b[1], q[1] - R); b[2] = Math.max(b[2], q[0] + R); b[3] = Math.max(b[3], q[1] + R);
      if (z - r < 0.3) this.foot = Math.max(this.foot, Math.abs(x) + r, Math.abs(y) + r);
      this.o.push(`<circle class="k" cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(R)}" style="fill:${this.col(c)}"/><ellipse cx="${f1(q[0] - R * 0.34)}" cy="${f1(q[1] - R * 0.4)}" rx="${f1(R * 0.26)}" ry="${f1(R * 0.17)}" fill="#fff" opacity=".5" transform="rotate(-32 ${f1(q[0] - R * 0.34)} ${f1(q[1] - R * 0.4)})"/>`);
      return this;
    }
    gable({ x = 0, y = 0, z = 0, w = 2, d = 2, h = 1, c, wall, cap }) { // ridge runs along x
      const a = w / 2, b = d / 2, P = (i, j, k) => this.p(x + i * a, y + j * b, z + k * h);
      this.poly([P(-1, -1, 0), P(1, -1, 0), P(1, 0, 1), P(-1, 0, 1)], c, 14);
      this.poly([P(1, 1, 0), P(1, -1, 0), P(1, 0, 1)], wall || c, -18);
      this.poly([P(-1, 1, 0), P(1, 1, 0), P(1, 0, 1), P(-1, 0, 1)], c, 4);
      if (cap && this.t.topping && this.t.topping.style === 'beads') { this.beads([x - a, y + b, z], [x + a, y + b, z]); this.beads([x + a, y + b, z], [x + a, y, z + h], 0); }
      else if (cap && this.t.topping) {
        const n = 9, edge = Array.from({ length: n + 1 }, (_, i) => { const u = -1 + (2 * i) / n, v = 0.4 + 0.22 * wave(i); return P(u * 1.02, v, 1 - v + 0.03); });
        this.top([P(1.02, 0, 1.06), P(-1.02, 0, 1.06), ...edge]);
      }
      return this;
    }
    top(ps) { // topping silhouette, inner edge smoothed
      let s = `M${f1(ps[0][0])} ${f1(ps[0][1])}`;
      for (let i = 1; i < ps.length - 1; i++) { const m = [(ps[i][0] + ps[i + 1][0]) / 2, (ps[i][1] + ps[i + 1][1]) / 2]; s += `Q${f1(ps[i][0])} ${f1(ps[i][1])} ${f1(m[0])} ${f1(m[1])}`; }
      const e = ps[ps.length - 1];
      this.o.push(`<path class="k k-top" d="${s}L${f1(e[0])} ${f1(e[1])}Z" style="fill:${this.col(this.t.topping.c)}"/>`);
    }
    beads(p, q, sag = 0.16) { // garland topping: alternating blossoms strung between two points
      const T = this.t.topping, L = Math.hypot(...p.map((v, i) => q[i] - v)), n = Math.max(3, Math.round(L / 0.24));
      for (let i = 0; i <= n; i++) { const t = i / n, bay = (t * Math.max(1, Math.round(L / 1.4))) % 1, w = p.map((v, j) => v + (q[j] - v) * t); this.ball({ x: w[0], y: w[1], z: w[2] - sag * 4 * bay * (1 - bay), r: 0.13, c: i % 2 ? T.c : T.c2 || T.c }); }
    }
    drape({ x = 0, y = 0, z = 0, w, d, r }) { // the theme's topping (snow, moss, petals…) on a flat top
      const T = this.t.topping; if (!T) return this;
      const rise = T.rise ?? 0.14, drip = T.drip ?? 0.42;
      if (T.style === 'flat') { const s = T.drip ?? 0.12, t = z + (T.rise ?? 0.03); // a thin, straight-edged layer: dust, damp, moonlight
        if (r) { const R = (zz) => Array.from({ length: 28 }, (_, i) => { const q = (i / 28) * Math.PI * 2; return this.p(x + r * Math.cos(q), y + r * Math.sin(q), zz); }); this.poly(hull([...R(z - s), ...R(t)]), T.c, -12); this.poly(R(t), T.c); return this; }
        const P = (i, j, k) => this.p(x + (i * w) / 2, y + (j * d) / 2, k); this.poly([P(-1, 1, z - s), P(1, 1, z - s), P(1, 1, t), P(-1, 1, t)], T.c, -8); this.poly([P(1, 1, z - s), P(1, -1, z - s), P(1, -1, t), P(1, 1, t)], T.c, -20); this.poly([P(-1, 1, t), P(1, 1, t), P(1, -1, t), P(-1, -1, t)], T.c); return this; }
      if (r && T.style !== 'beads') { // round lid: follow the rim, drips on the near half
        const n = 24, ps = []; for (let i = 0; i <= n; i++) { const q = (-0.25 + (i / n) * 2) * Math.PI, near = i > 0 && i < n / 2; ps.push(this.p(x + (r + 0.05) * Math.cos(q), y + (r + 0.05) * Math.sin(q), near ? z - drip * wave(i) : z + rise)); }
        this.top(ps); return this;
      }
      if (r) { w = d = r * 1.75; }
      const a = w / 2 + 0.04, b = d / 2 + 0.04;
      if (T.style === 'beads') { this.beads([x - a, y + b, z], [x + a, y + b, z]); this.beads([x + a, y + b, z], [x + a, y - b, z]); return this; }
      const n = Math.max(3, Math.round(w * 2)), m = Math.max(3, Math.round(d * 2)), ps = [];
      ps.push(this.p(x + a, y - b, z + rise), this.p(x - a, y - b, z + rise));
      for (let i = 0; i <= n; i++) ps.push(this.p(x - a + (2 * a * i) / n, y + b, z - drip * wave(i)));
      for (let i = 1; i <= m; i++) ps.push(this.p(x + a, y + b - (2 * b * i) / m, z - drip * wave(i + n)));
      this.top(ps); return this;
    }
    slab(q, { c, thick = 0.12, grid, line = 'ink', lit } = {}) { // tilted panel: 4 corners [x,y,z], back-left first, clockwise seen from above
      const P = (u, v, dz = 0) => { const l = (i, a, b, t) => a[i] + (b[i] - a[i]) * t; return this.p(...[0, 1, 2].map((i) => { const top = l(i, q[0], q[1], u), bot = l(i, q[3], q[2], u); return top + (bot - top) * v + (i === 2 ? dz : 0); })); };
      this.poly([P(0, 1, -thick), P(1, 1, -thick), P(1, 1), P(0, 1)], 'metal'); this.poly([P(1, 1, -thick), P(1, 0, -thick), P(1, 0), P(1, 1)], 'metal', -20);
      this.poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], c, lit ? 14 : 0);
      if (grid) { for (let i = 1; i < grid[0]; i++) this.line([P(i / grid[0], 0), P(i / grid[0], 1)], line, 1, 'opacity=".75"'); for (let i = 1; i < grid[1]; i++) this.line([P(0, i / grid[1]), P(1, i / grid[1])], line, 1, 'opacity=".75"'); }
      return this;
    }
    /* flat details on a face. axis: 'x' (right face, plane x=at), 'y' (left face, plane y=at), 'z' (top, plane z=at) */
    on(axis, at, u, v) { return axis === 'x' ? this.p(at, u, v) : axis === 'y' ? this.p(u, at, v) : this.p(u, v, at); }
    face(axis, { at, u = 0, v = 0, w = 1, h = 1, c, plain }) { // u,v = centre
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => this.on(axis, at, u + (i * w) / 2, v + (j * h) / 2));
      this.o.push(`<path class="${plain ? '' : 'k k-thin'}" d="${path(q)}" style="fill:${this.shade(c, axis === 'x' ? -10 : 0)}"/>`); return this;
    }
    dot(axis, { at, u = 0, v = 0, r = 0.2, c, plain }) {
      const q = Array.from({ length: 20 }, (_, i) => this.on(axis, at, u + r * Math.cos((i / 10) * Math.PI), v + r * Math.sin((i / 10) * Math.PI)));
      this.o.push(`<path class="${plain ? '' : 'k k-thin'}" d="${path(q)}" style="fill:${this.col(c)}"/>`); return this;
    }
    mark(axis, { at, pts, c, w = 2 }) { this.line(pts.map(([u, v]) => this.on(axis, at, u, v)), c, w); return this; }
    text(axis, { at, u = 0, v = 0, size = 0.5, c = 'ink', s }) {
      const o = this.on(axis, at, u, v), m = axis === 'x' ? [CX, -0.5, 0, 1] : [CX, 0.5, 0, 1];
      this.o.push(`<text transform="matrix(${m.map((n) => n.toFixed(3)).join(' ')} ${f1(o[0])} ${f1(o[1])})" text-anchor="middle" dominant-baseline="central" font-size="${size * U}" font-weight="700" style="fill:${this.col(c)};font-family:var(--f-display)">${D.esc(s)}</text>`); return this;
    }
    tube(pts, { r = 0.1, c = 'wire' } = {}) {
      const q = pts.map((p) => this.p(...p)), w = r * 2.4 * U;
      this.line(q, 'var(--s-ink)', w + 2.6); this.line(q, c, w); this.line(q.map((p) => [p[0] - w * 0.12, p[1] - w * 0.22]), '#ffffff', w * 0.22, 'opacity=".45"');
      return this;
    }
    glow({ x = 0, y = 0, z = 0, r = 1, c = 'light' }) {
      const q = D.iso(x, y, z);
      for (const [k, o] of [[1, 0.14], [0.66, 0.2], [0.36, 0.34]]) this.o.push(`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r * k * U)}" style="fill:${this.col(c)}" opacity="${o}"/>`);
      return this;
    }
    /* animated sub-group: bob | shake | swing | blink | pulse | steam */
    anim(kind, fn, { delay = 0, speed = 1 } = {}) {
      this.o.push(`<g class="a-${kind}" style="animation-delay:${-delay}s;--spd:${speed}">`); fn(this); this.o.push('</g>'); return this;
    }
  };
  D.draw = function (name, spec, theme) {
    const fn = (theme && theme.props && theme.props[name]) || D.props[name];
    if (!fn) throw new Error(`Unknown prop "${name}". Define it with Diorama.prop("${name}", (k, s) => …).`);
    const k = new D.SvgKit(theme); fn(k, spec || {});
    return { svg: k.o.join(''), box: k.b, foot: k.foot };
  };
  D.thumb = function (name, theme, spec) {
    const { svg, box: b } = D.draw(name, spec, theme), p = 4;
    return `<svg viewBox="${f1(b[0] - p)} ${f1(b[1] - p)} ${f1(b[2] - b[0] + 2 * p)} ${f1(b[3] - b[1] + 2 * p)}" aria-hidden="true">${svg}</svg>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
