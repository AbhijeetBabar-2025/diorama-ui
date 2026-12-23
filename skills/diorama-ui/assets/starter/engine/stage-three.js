/* ThreeStage: the same scenes and props as IsoStage, drawn as toon-shaded 3D with ink outlines.
   ThreeKit implements the SvgKit methods with meshes, so a prop written once works in both.
   Load as a module, after core.js and stage.js, before mount(). See references/three-renderer.md. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const D = window.Diorama, V = (x, y, z = 0) => new THREE.Vector3(x, z, y); // kit axes (z up) to three axes (y up)
const INK = 0.035, OUTLINE = 2; // OUTLINE: a layer the shadow camera and bounding boxes skip
const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat); ramp.needsUpdate = true;

class ThreeKit {
  constructor(theme, mats) { this.t = theme; this.m = mats; this.g = this.root = new THREE.Group(); this.anims = []; }
  hex(c = 'neutral') { return /^#/.test(c) ? c : this.m.colors[c] || '#cccccc'; }
  mat(c, opts = {}) { return this.m.get(this.hex(c), opts); }
  add(geo, c, { ink = true, ...opts } = {}) {
    const mesh = new THREE.Mesh(geo, this.mat(c, opts)); mesh.castShadow = !opts.transparent; mesh.receiveShadow = true; this.g.add(mesh);
    if (ink) { const o = new THREE.Mesh(geo, this.m.ink); o.userData.ink = true; o.layers.set(OUTLINE); mesh.add(o); }
    return mesh;
  }
  geo(ps, tris) { // flat-shaded polyhedron from kit-space points
    const a = []; tris.forEach((t) => t.forEach((i) => a.push(...V(...ps[i]).toArray()))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
  }
  edges(mesh) { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), this.m.line)); return mesh; }
  p(x, y, z) { return [x, y, z]; }
  poly(ps, c) { this.edges(this.add(this.geo(ps, ps.slice(2).map((_, i) => [0, i + 1, i + 2])), c, { ink: false, side: THREE.DoubleSide })); }
  line(ps, c) { this.tube(ps, { r: 0.02, c, ink: false }); }

  box({ x = 0, y = 0, z = 0, w = 1, d = 1, h = 1, c, cap }) {
    const m = this.add(new RoundedBoxGeometry(w, h, d, 3, Math.min(0.09, w / 5, d / 5, h / 5)), c); m.position.copy(V(x, y, z + h / 2)); if (cap) this.drape({ x, y, z: z + h, w, d }); return this;
  }
  cyl({ x = 0, y = 0, z = 0, r = 0.5, r2 = r, h = 1, c, cap, axis = 'z' }) {
    const m = this.add(new THREE.CylinderGeometry(Math.max(r2, 0.001), r, h, 36), c); if (axis === 'x') m.rotation.z = -Math.PI / 2; if (axis === 'y') m.rotation.x = Math.PI / 2; m.position.copy(V(x, y, axis === 'z' ? z + h / 2 : z)); if (cap) this.drape({ x, y, z: z + h, r: r2 }); return this; }
  ball({ x = 0, y = 0, z = 0, r = 0.5, c }) { this.add(new THREE.SphereGeometry(r, 28, 18), c).position.copy(V(x, y, z)); return this; }
  gable({ x = 0, y = 0, z = 0, w = 2, d = 2, h = 1, c, wall, cap }) {
    const a = w / 2, b = d / 2, P = (i, j, k) => [x + i * a, y + j * b, z + k * h];
    const ps = [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0), P(-1, 0, 1), P(1, 0, 1)];
    this.edges(this.add(this.geo(ps, [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 1, 2], [0, 2, 3]]), c)); this.edges(this.add(this.geo(ps, [[2, 1, 5], [0, 3, 4]]), wall || c, { ink: false }));
    const T = this.t.topping; if (cap && T) {
      if (T.style === 'beads') { this.beads([x - a, y + b, z], [x + a, y + b, z]); this.beads([x + a, y + b, z], [x + a, y, z + h], 0); }
      else for (const s of [-1, 1]) { const L = Math.hypot(b, h) * 0.55, m = this.add(new RoundedBoxGeometry(w * 1.02, 0.16, L, 3, 0.07), T.c, { soft: true }); m.position.copy(V(x, y + s * b * 0.27, z + h * 0.73 + 0.07)); m.rotation.x = s * Math.atan2(h, b); }
    } return this;
  }
  beads(p, q, sag = 0.16) { const T = this.t.topping, L = Math.hypot(...p.map((v, i) => q[i] - v)), n = Math.max(3, Math.round(L / 0.24)); for (let i = 0; i <= n; i++) { const t = i / n, bay = (t * Math.max(1, Math.round(L / 1.4))) % 1, w = p.map((v, j) => v + (q[j] - v) * t); this.ball({ x: w[0], y: w[1], z: w[2] - sag * 4 * bay * (1 - bay), r: 0.13, c: i % 2 ? T.c : T.c2 || T.c }); } }
  drape({ x = 0, y = 0, z = 0, w, d, r }) {
    const T = this.t.topping; if (!T) return this;
    if (T.style === 'flat' || (r && T.style !== 'beads')) { const s = T.style === 'flat' ? T.drip ?? 0.12 : 0.1, hh = s + (T.rise ?? 0.03), g = r ? new THREE.CylinderGeometry(r + 0.04, r + 0.04, hh, 36) : new RoundedBoxGeometry(w + 0.05, hh, d + 0.05, 2, 0.03); this.add(g, T.c, { soft: true }).position.copy(V(x, y, z - s + hh / 2)); return this; }
    if (r) w = d = r * 1.75; const a = w / 2, b = d / 2;
    if (T.style === 'beads') { [[[-a, b], [a, b]], [[a, b], [a, -b]], [[a, -b], [-a, -b]], [[-a, -b], [-a, b]]].forEach(([p, q]) => this.beads([x + p[0], y + p[1], z], [x + q[0], y + q[1], z])); return this; }
    const rise = (T.rise ?? 0.14) + 0.06, drip = T.drip ?? 0.42, put = (g, px, py, pz) => this.add(g, T.c, { soft: true }).position.copy(V(px, py, pz));
    put(new RoundedBoxGeometry(w + 0.1, rise, d + 0.1, 3, rise * 0.45), x, y, z + rise / 2 - 0.02);
    const run = (len, at) => { const n = Math.max(3, Math.round(len * 2)); for (let i = 0; i < n; i++) { const h = drip * (0.55 + 0.45 * Math.sin(i * 2.4 + 0.7)) + 0.12, u = -len / 2 + (len * (i + 0.5)) / n; at(new THREE.CapsuleGeometry(len / n / 2, Math.max(0.01, h - len / n / 2), 4, 12), u, z - h / 2 + 0.08); } };
    run(w, (g, u, pz) => put(g, x + u, y + b, pz)); run(d, (g, u, pz) => put(g, x + a, y + u, pz)); return this;
  }
  slab(q, { c, thick = 0.12, grid, line = 'ink', lit } = {}) {
    const lo = q.map(([x, y, z]) => [x, y, z - thick]);
    this.edges(this.add(this.geo([...q, ...lo], [[0, 3, 2], [0, 2, 1], [4, 5, 6], [4, 6, 7], [3, 7, 6], [3, 6, 2], [2, 6, 5], [2, 5, 1], [1, 5, 4], [1, 4, 0], [0, 4, 7], [0, 7, 3]]), c, lit ? { emissive: 0.25 } : {}));
    const P = (u, v) => [0, 1, 2].map((i) => { const t = q[0][i] + (q[1][i] - q[0][i]) * u, b = q[3][i] + (q[2][i] - q[3][i]) * u; return t + (b - t) * v + (i === 2 ? 0.02 : 0); });
    if (grid) { for (let i = 1; i < grid[0]; i++) this.tube([P(i / grid[0], 0), P(i / grid[0], 1)], { r: 0.015, c: line, ink: false }); for (let i = 1; i < grid[1]; i++) this.tube([P(0, i / grid[1]), P(1, i / grid[1])], { r: 0.015, c: line, ink: false }); }
    return this;
  }
  on(axis, at, u, v, lift = 0) { return axis === 'x' ? V(at + lift, u, v) : axis === 'y' ? V(u, at + lift, v) : V(u, v, at + lift); }
  turn(m, axis) { if (axis === 'x') m.rotation.y = Math.PI / 2; else if (axis === 'z') m.rotation.x = -Math.PI / 2; return m; }
  decal(axis, at, u, v, geo, c, plain) { // plates, so details keep an outline and a little depth
    const m = this.turn(this.add(geo, c, { ink: !plain }), axis); m.castShadow = false; m.position.copy(this.on(axis, at, u, v, plain ? 0.035 : 0.01)); return this;
  }
  face(axis, { at, u = 0, v = 0, w = 1, h = 1, c, plain }) { return this.decal(axis, at, u, v, new RoundedBoxGeometry(w, h, 0.06, 2, 0.02), c, plain); }
  dot(axis, { at, u = 0, v = 0, r = 0.2, c, plain }) { const g = new THREE.CylinderGeometry(r, r, 0.07, 24); g.rotateX(Math.PI / 2); return this.decal(axis, at, u, v, g, c, plain); }
  mark(axis, { at, pts, c, w = 2 }) { const n = { x: (u, v) => [at + 0.05, u, v], y: (u, v) => [u, at + 0.05, v], z: (u, v) => [u, v, at + 0.05] }[axis]; return this.tube(pts.map(([u, v]) => n(u, v)), { r: w * 0.017, c, ink: false, sharp: true }); }
  text(axis, { at, u = 0, v = 0, size = 0.5, c = 'ink', s }) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'), font = `700 64px ${this.t.fonts.display}`; x.font = font; cv.width = Math.ceil(x.measureText(s).width) + 12; cv.height = 84; x.font = font; x.fillStyle = this.hex(c); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cv.width / 2, 44);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry((size * 1.3 * cv.width) / cv.height, size * 1.3), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.userData.own = true;
    this.turn(m, axis).position.copy(this.on(axis, at, u, v, 0.05)); this.g.add(m); return this;
  }
  tube(pts, { r = 0.1, c = 'wire', ink = true, sharp } = {}) {
    const vs = pts.map((p) => V(...p)); let curve;
    if (vs.length === 2) curve = new THREE.LineCurve3(vs[0], vs[1]); else if (sharp || vs.length < 4) { curve = new THREE.CurvePath(); for (let i = 1; i < vs.length; i++) curve.add(new THREE.LineCurve3(vs[i - 1], vs[i])); } else curve = new THREE.CatmullRomCurve3(vs, false, 'catmullrom', 0.1);
    this.add(new THREE.TubeGeometry(curve, Math.max(1, vs.length * 6), r, 10), c, { ink }); return this;
  }
  glow({ x = 0, y = 0, z = 0, r = 1, c = 'light' }) { const s = new THREE.Sprite(this.m.glow(this.hex(c))); s.scale.setScalar(r * 2.4); s.position.copy(V(x, y, z)); s.userData.skip = true; this.g.add(s); return this; }
  anim(kind, fn, { delay = 0, speed = 1 } = {}) { const up = this.g, g = new THREE.Group(); up.add(g); this.g = g; fn(this); this.g = up; this.anims.push({ g, kind, delay, speed }); return this; }
}

class Materials {
  constructor(theme, vars) {
    this.colors = Object.fromEntries(Object.entries(vars).filter(([k]) => k.startsWith('--s-')).map(([k, v]) => [k.slice(4), v])); this.cache = new Map();
    this.ink = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: new THREE.Color(this.colors.ink) }, w: { value: INK * ((theme.shape || {}).ink || 1.5) / 1.6 } }, vertexShader: 'uniform float w; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * w, 1.); }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });
    this.line = new THREE.LineBasicMaterial({ color: this.colors.ink });
  }
  get(hex, o) { const k = hex + JSON.stringify(o); if (!this.cache.has(k)) this.cache.set(k, new THREE.MeshToonMaterial({ color: hex, gradientMap: ramp, side: o.side ?? THREE.FrontSide, emissive: hex, emissiveIntensity: o.emissive ?? (o.soft ? 0.18 : 0.06) })); return this.cache.get(k); }
  glow(hex) { const k = 'glow' + hex; if (!this.cache.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, hex + 'bb'); g.addColorStop(1, hex + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.cache.set(k, new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); } return this.cache.get(k); }
  dispose() { this.cache.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); this.ink.dispose(); this.line.dispose(); }
}

D.ThreeStage = class extends D.Stage {
  init() {
    const r = (this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true })); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.domElement.setAttribute('aria-hidden', 'true'); this.world.appendChild(r.domElement);
    this.S = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, 1, 1, 400); this.cam.layers.enable(OUTLINE); this.look = new THREE.Vector3(); this.yaw = this.turnBy = 0; this.pitch = 0.62; this.t = 0;
    this.S.add(new THREE.HemisphereLight('#ffffff', '#d8c8b8', 1.5)); const s = (this.sun = new THREE.DirectionalLight('#fff4e2', 1.75)); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; s.shadow.radius = 5; this.S.add(s, s.target);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.2 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.S.add(this.floor); this.ray = new THREE.Raycaster();
    r.domElement.addEventListener('pointermove', (e) => { if (!e.buttons) r.domElement.style.cursor = this.hit(e) ? 'pointer' : ''; });
    let held = null; // clicking a model does what its label button does
    r.domElement.addEventListener('pointerdown', (e) => { const h = !e.button && this.hit(e); if (!h) return; e.stopPropagation(); r.domElement.setPointerCapture(e.pointerId); const a = h.spec.act; if (a.hold) this.onAct('hold', (held = a.hold), true); if (a.toggle) this.onAct('toggle', a.toggle); if (a.tap) this.onAct('tap', a.tap); });
    ['pointerup', 'pointercancel'].forEach((t) => r.domElement.addEventListener(t, () => { if (held) this.onAct('hold', held, false); held = null; }));
  }
  destroy() { super.destroy(); this.gl.dispose(); }
  hit(e) { const b = this.host.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam); const list = [...this.ents.values()].filter((x) => x.spec.act); const h = this.ray.intersectObjects(list.map((x) => x.obj), true)[0]; return h && list.find((x) => { let o = h.object; while (o && o !== x.obj) o = o.parent; return o; }); }
  setTheme(theme) {
    if (this.mats) this.mats.dispose(); const css = getComputedStyle(document.documentElement), vars = {}; for (const k of document.documentElement.style) if (k.startsWith('--')) vars[k] = css.getPropertyValue(k).trim();
    this.mats = new Materials(theme, vars); this.floor.material.opacity = +vars['--shadow'] || 0.2;
    if (this.grid) { this.S.remove(this.grid); this.grid.geometry.dispose(); this.grid.material.dispose(); }
    this.grid = new THREE.GridHelper(120, 80, vars['--grid'], vars['--grid']); this.grid.position.y = -0.01; this.S.add(this.grid); this.S.fog = new THREE.Fog(vars['--floor'], 60, 110);
    this.packets.forEach((p) => this.removePacket(p)); this.packets = []; for (const l of this.links.values()) l.key = ''; super.setTheme(theme);
  }
  free(o) { o.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.userData.own) { n.material.map.dispose(); n.material.dispose(); } }); o.removeFromParent(); }
  build(prop, spec) { const k = new ThreeKit(this.theme, this.mats), fn = (this.theme.props && this.theme.props[prop]) || D.props[prop]; if (!fn) throw new Error(`Unknown prop "${prop}".`); fn(k, spec); return k; }
  drawEnt(e) {
    const k = this.build(e.spec.prop, e.spec), first = !e.obj; if (e.obj) this.free(e.obj); e.obj = k.root; e.anims = k.anims; if (first) e.born = this.t; this.S.add(e.obj);
    const b = new THREE.Box3(); e.obj.updateMatrixWorld(true); e.obj.traverse((n) => { if (n.isMesh && !n.userData.ink) { n.geometry.computeBoundingBox(); b.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld)); } }); e.b3 = b;
    const foot = D.draw(e.spec.prop, e.spec, this.theme).foot; if (foot !== e.foot) { e.foot = foot; for (const l of this.links.values()) if (l.spec && (l.spec.from === e.id || l.spec.to === e.id)) l.stale = true; }
  }
  placeEnt(e) { e.obj.position.copy(V(...e.pos)); const dim = !!e.spec.dim; if (e.dim !== dim || e.obj !== e.dimObj) { e.dim = dim; e.dimObj = e.obj; e.obj.traverse((n) => { if (n.isMesh && !n.userData.ink && dim) { n.material = n.material.clone(); n.material.transparent = true; n.material.opacity = 0.32; n.castShadow = false; } else if (n.userData.ink) n.visible = !dim; }); if (!dim && e.wasDim) this.drawEnt(e); e.wasDim = dim; e.dimObj = e.obj; e.obj.position.copy(V(...e.pos)); } }
  sortEnts() {} removeEnt(e) { this.free(e.obj); }
  drawLink(l) {
    if (l.obj) this.free(l.obj); const s = l.spec, k = new ThreeKit(this.theme, this.mats), pipe = s.style === 'pipe', z = pipe ? 0.14 : 0.04, css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    const c = s.color || (s.tone ? css('--' + s.tone) : pipe ? 'wire' : css('--link') || css('--ink')), pts = l.pts.map((p) => [p[0], p[1], p[2] + z]);
    if (s.style === 'dashed') for (let d = 0; d < l.m.len - 0.2; d += 0.55) k.tube([l.m.at(d), l.m.at(d + 0.3)].map((p) => [p[0], p[1], z]), { r: 0.035, c, ink: false }); else k.tube(pts, { r: pipe ? 0.13 : 0.035, c, ink: pipe });
    const head = (a, b) => { const g = new THREE.ConeGeometry(0.16, 0.42, 14), m = k.add(g, c, { ink: false }), dir = V(b[0] - a[0], b[1] - a[1]).normalize(); m.position.copy(V(...b)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }, n = pts.length;
    if (!pipe && s.heads !== 'none') head(pts[n - 2], pts[n - 1]); if (s.heads === 'both') head(pts[1], pts[0]);
    if (s.cut) { const m = l.m.at(l.m.len / 2), bad = css('--bad'); for (const q of [-1, 1]) k.tube([[m[0] - 0.35, m[1] - 0.35 * q, 0.35], [m[0] + 0.35, m[1] + 0.35 * q, 0.35]], { r: 0.07, c: bad }); }
    l.obj = k.root; this.S.add(l.obj);
  }
  removeLink(l) { if (l.obj) this.free(l.obj); }
  makePacket(p) { // SVG packets become small HTML tokens; prop packets become small models
    if (D.packets[p.kind]) { p.node = D.el('span', 'pk3', null, `<svg viewBox="-11 -11 22 22" width="26" height="26">${D.packets[p.kind]}</svg>`); p.node.style.cssText = 'position:absolute;left:-13px;top:-13px;line-height:0'; this.labels.prepend(p.node); } else { p.obj = this.build(p.kind, {}).root; p.obj.scale.setScalar(0.5); this.S.add(p.obj); } return p;
  }
  placePacket(p, w) { if (p.node) { const q = this.project([w[0], w[1], 0.4]); p.node.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; p.node.style.opacity = p.fade; } else { const o = p.obj.position, n = V(w[0], w[1], 0.05); if (o.distanceToSquared(n) > 1e-6) p.obj.rotation.y = -Math.atan2(n.z - o.z, n.x - o.x); o.copy(n); } }
  removePacket(p) { if (p.node) p.node.remove(); if (p.obj) this.free(p.obj); }

  project(w) { const [W, H] = this.size, v = V(...w).project(this.cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; }
  screenBox(e) { let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let i = 0; i < 8; i++) { const b = e.b3, q = this.project([e.pos[0] + (i & 1 ? b.max.x : b.min.x), e.pos[1] + (i & 2 ? b.max.z : b.min.z), e.pos[2] + (i & 4 ? b.max.y : b.min.y)]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } const c = this.project([e.pos[0], e.pos[1], e.pos[2] + e.b3.max.y]); return { cx: (x0 + x1) / 2, y0: Math.max(y0, c[1] - 12), y1 }; }
  turn(s) { this.turnBy += s * (Math.PI / 6); } drag(dx, dy, shift) { if (shift) return this.pan(dx, dy); this.turnBy -= dx * 0.006; this.pitch = Math.max(0.2, Math.min(1.35, this.pitch + dy * 0.004)); this.dirty = true; this.fit(); }
  reset() { this.pitch = 0.62; super.reset(); }
  fit() { // place the camera so every corner of every step's models lands inside the padded stage
    const [W, H] = this.size; this.gl.setPixelRatio(Math.min(2, devicePixelRatio)); this.gl.setSize(W, H, false);
    const pts = []; for (const s of this.frameScenes) for (const e of Object.values(s.entities)) { const r = D.draw(e.prop, e, this.theme), f = r.foot || 0.8, h = Math.max(0.5, (-r.box[1] - f * 6) / D.UNIT); for (const i of [-f, f]) for (const j of [-f, f]) for (const k of [0, h]) pts.push(V(e.at[0] + i, e.at[1] + j, (e.at[2] || 0) + k)); }
    for (const q of this.linkCorners()) pts.push(V(q[0], q[1], 0));
    if (!pts.length) return; const box = new THREE.Box3().setFromPoints(pts); box.getCenter(this.look); this.pts = pts;
    const above = this.theme && this.theme.labels === 'above', t = (this.padTop ?? 56) + (above ? 30 : 0), b = (this.padBottom ?? 40) + (above ? 10 : 30), c = this.cam; c.aspect = W / H; c.clearViewOffset(); c.updateProjectionMatrix(); this.dist = 60; this.aim();
    let mid = [0, 0]; const iw = W - (W < 560 ? 28 : 110), ih = H - t - b; // two passes: perspective shifts the centre as the camera moves in
    for (let n = 0; n < 3; n++) { const m = [1e9, 1e9, -1e9, -1e9]; for (const p of pts) { const v = p.clone().project(c), x = (v.x * W) / 2, y = (-v.y * H) / 2; m[0] = Math.min(m[0], x); m[1] = Math.min(m[1], y); m[2] = Math.max(m[2], x); m[3] = Math.max(m[3], y); } this.dist = Math.max(14, this.dist * Math.max((m[2] - m[0]) / iw, (m[3] - m[1]) / ih)); mid = [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2]; this.aim(); }
    this.dist /= this.zoomBy; c.setViewOffset(W, H, mid[0] * this.zoomBy - this.panBy[0], mid[1] * this.zoomBy - this.panBy[1] - (t - b) / 2, W, H); this.aim();
    const R = box.getSize(new THREE.Vector3()).length() / 2 + 3, cam = this.sun.shadow.camera; Object.assign(cam, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 90 }); cam.updateProjectionMatrix(); this.sun.target.position.copy(this.look); this.sun.position.copy(this.look).add(new THREE.Vector3(12, 30, -6));
    if (this.S.fog) { this.S.fog.near = this.dist + R * 0.8; this.S.fog.far = this.dist + R * 3; }
  }
  aim() { const a = Math.PI / 4 + 0.12 + this.yaw, p = this.pitch; this.cam.position.set(this.look.x + Math.sin(a) * Math.cos(p) * this.dist, this.look.y + Math.sin(p) * this.dist, this.look.z + Math.cos(a) * Math.cos(p) * this.dist); this.cam.lookAt(this.look); this.cam.updateMatrixWorld(); }
  render(dt) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches; if (!this.paused) this.t += dt;
    const d = this.turnBy - this.yaw; if (Math.abs(d) > 0.001) { this.yaw += still ? d : d * (1 - Math.exp(-dt * 8)); this.aim(); this.dirty = true; }
    for (const e of this.ents.values()) {
      const k = still ? 1 : Math.min(1, (this.t - e.born) / 0.45); if (e.obj) e.obj.scale.setScalar(k < 1 ? 1 + 1.6 * (k - 1) ** 3 + 0.6 * (k - 1) ** 2 || 0.001 : 1);
      for (const a of e.anims || []) { const t = (this.t + a.delay) * a.speed, g = a.g; if (a.kind === 'bob') g.position.y = Math.sin(t * 3.5) * 0.12; else if (a.kind === 'shake') g.position.x = Math.sin(t * 55) * 0.04; else if (a.kind === 'swing') g.rotation.z = Math.sin(t * 4.5) * 0.16; else if (a.kind === 'blink') g.visible = t % 1.6 < 0.8; else if (a.kind === 'pulse') g.scale.setScalar(1 + 0.08 * Math.sin(t * 4.5)); else if (a.kind === 'steam') { const q = (t / 1.6) % 1; g.position.y = q * 1.3; g.children.forEach((m) => m.scale.setScalar(Math.max(0.01, Math.sin(q * Math.PI)))); } }
    }
    if (this.theme) this.gl.render(this.S, this.cam);
  }
};
