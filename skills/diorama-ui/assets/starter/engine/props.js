/* Starter prop library. Each prop is one function drawn with the kit, so it works in both renderers
   and takes its colours and toppings from the active theme. All follow references/style-guide.md:
   a stone base 0.2 high, scene colour names only, red and green only when the state says so. */
(function (D) {
  const windows = (k, axis, at, us, v, lit) => us.forEach((u) => {
    k.face(axis, { at, u, v, w: 0.62, h: 0.7, c: lit ? 'light' : 'glass' });
    k.mark(axis, { at, pts: [[u, v - 0.33], [u, v + 0.33]], c: 'ink', w: 1.2 });
  });
  D.prop('house', (k, s) => {
    k.box({ w: 3.6, d: 3, h: 0.2, c: 'stone' });
    k.box({ z: 0.2, w: 3, d: 2.4, h: 1.75, c: s.c || 'wall' });
    windows(k, 'y', 1.2, [-0.85, 0.85], 1.2, s.lit); k.face('y', { at: 1.2, u: 0, v: 0.78, w: 0.6, h: 1.05, c: 'primary' });
    windows(k, 'x', 1.5, [0], 1.2, s.lit);
    k.gable({ z: 1.95, w: 3.5, d: 3, h: 1.25, c: 'roof', wall: s.c || 'wall', cap: 1 });
    if (s.lit) k.glow({ x: 1.5, y: 0, z: 1.2, r: 1.1 });
  });
  D.prop('solar', (k, s) => {
    k.box({ w: 2.8, d: 2.4, h: 0.2, c: 'stone' });
    k.box({ x: -0.6, z: 0.2, w: 0.2, d: 1.6, h: 1.1, c: 'metal' });
    k.slab([[-1.3, -1.3, 1.95], [1.3, -1.3, 0.65], [1.3, 1.3, 0.65], [-1.3, 1.3, 1.95]], { c: 'screen', lit: s.lit, thick: 0.14, grid: [3, 4], line: 'glass' });
  });
  D.prop('sun', (k, s) => { k.glow({ z: 0, r: 1.2 + 1.6 * (s.power ?? 1), c: 'light' }); k.ball({ z: 0, r: 0.62, c: 'light' }); });
  D.prop('cloud', (k) => k.anim('bob', () => { for (const [x, y, z, r] of [[-0.9, 0.5, 0, 0.5], [0.9, -0.5, 0, 0.55], [0, 0, 0.35, 0.75], [0.3, 0.5, 0, 0.5]]) k.ball({ x, y, z, r, c: 'cloud' }); }, { speed: 0.4 }));
  D.prop('battery', (k, s) => { // level 0..1
    const L = s.level ?? 0.5;
    k.box({ w: 2.2, d: 1.8, h: 0.2, c: 'stone' }); k.box({ z: 0.2, w: 1.8, d: 1.4, h: 2.3, c: s.c || 'primary', cap: 1 });
    k.face('y', { at: 0.7, u: 0, v: 1.25, w: 0.85, h: 1.5, c: 'screen' });
    if (L > 0.02) k.face('y', { at: 0.7, u: 0, v: 0.56 + 0.69 * L, w: 0.65, h: 1.38 * L, c: L < 0.25 ? 'bad' : 'good', plain: 1 });
    k.mark('x', { at: 0.9, pts: [[-0.12, 1.75], [0.18, 1.32], [-0.18, 1.22], [0.12, 0.8]], c: 'light', w: 3 });
  });
  D.prop('machine', (k, s) => { // a generic working box: s.on, s.down, s.screen
    k.box({ w: 2.6, d: 2.2, h: 0.2, c: 'stone' }); k.box({ z: 0.2, w: 2.2, d: 1.8, h: 1.75, c: s.c || 'accent', cap: 1 });
    k.face('y', { at: 0.9, u: -0.3, v: 1.35, w: 1.15, h: 0.75, c: 'screen' });
    if (s.screen) k.text('y', { at: 0.9, u: -0.3, v: 1.35, size: 0.4, c: 'light', s: s.screen });
    k.dot('y', { at: 0.9, u: 0.68, v: 1.52, r: 0.15, c: s.down ? 'bad' : s.on ? 'good' : 'neutral' }); k.dot('y', { at: 0.9, u: 0.68, v: 1.08, r: 0.15, c: 'metal' });
    for (let i = 0; i < 4; i++) k.mark('x', { at: 1.1, pts: [[-0.5, 0.7 + i * 0.28], [0.5, 0.7 + i * 0.28]], c: 'ink', w: 2 });
  });
  D.prop('server', (k, s) => {
    const n = s.units || 3; k.box({ w: 2, d: 2, h: 0.2, c: 'stone' }); k.box({ z: 0.2, w: 1.6, d: 1.6, h: 0.9 * n + 0.2, c: s.c || 'machine', cap: 1 });
    for (let i = 0; i < n; i++) { const v = 0.75 + i * 0.9; k.face('y', { at: 0.8, v, w: 1.3, h: 0.62, c: 'screen' }); k.anim('blink', () => k.dot('y', { at: 0.8, u: 0.42, v, r: 0.09, c: s.down ? 'bad' : 'good', plain: 1 }), { delay: i * 0.4 }); k.mark('y', { at: 0.8, pts: [[-0.45, v], [0.1, v]], c: 'metal', w: 2 }); }
  });
  D.prop('pylon', (k) => {
    k.box({ w: 1.8, d: 1.8, h: 0.2, c: 'stone' });
    const L = [[-0.7, -0.7], [-0.7, 0.7], [0.7, -0.7], [0.7, 0.7]];
    L.forEach(([x, y]) => k.tube([[x, y, 0.2], [x * 0.25, y * 0.25, 3.4], [0, 0, 4.6]], { r: 0.045, c: 'metal' }));
    [[3.4, 1.5], [2.5, 1.1]].forEach(([z, w]) => { k.tube([[-w, 0, z], [w, 0, z]], { r: 0.05, c: 'metal' }); [-w, w].forEach((x) => k.ball({ x, z: z - 0.2, r: 0.1, c: 'accent' })); });
  });
  D.prop('person', (k, s) => {
    k.cyl({ r: 0.62, h: 0.2, c: 'stone' });
    k.cyl({ x: 0.17, y: -0.17, z: 0.2, r: 0.16, h: 0.56, c: 'ink' }); k.cyl({ x: -0.17, y: 0.17, z: 0.2, r: 0.16, h: 0.56, c: 'ink' });
    k.cyl({ z: 0.7, r: 0.42, r2: 0.3, h: 0.95, c: s.c || 'accent' });
    k.ball({ z: 2.04, r: 0.36, c: s.hair || 'hair' }); k.ball({ x: 0.1, y: 0.1, z: 1.97, r: 0.29, c: s.skin || 'skin' });
  });
  D.prop('tree', (k) => { k.cyl({ r: 0.8, h: 0.2, c: 'stone' }); k.cyl({ z: 0.2, r: 0.16, h: 0.5, c: 'wood' }); k.cyl({ z: 0.6, r: 0.95, r2: 0.3, h: 1, c: 'leaf', cap: 0 }); k.cyl({ z: 1.4, r: 0.7, r2: 0.02, h: 1.3, c: 'leaf' }); });
  D.prop('tower', (k, s) => {
    k.box({ w: 1.8, d: 1.8, h: 0.2, c: 'stone' }); [[-0.55, 0.55], [0.55, 0.55], [0.55, -0.55]].forEach(([x, y]) => k.tube([[x, y, 0.2], [0, 0, 4]], { r: 0.05, c: 'metal' }));
    [1.2, 2.2].forEach((z) => { const r = 0.55 * (1 - (z - 0.2) / 3.8); k.tube([[-r, r, z], [r, r, z], [r, -r, z]], { r: 0.035, c: 'metal' }); });
    k.anim('blink', () => k.ball({ z: 4.15, r: 0.2, c: s.down ? 'bad' : 'primary' }));
  });
  D.prop('button', (k, s) => { // s.pressed
    k.box({ w: 3, d: 3, h: 0.2, c: 'stone' }); k.box({ z: 0.2, w: 2.6, d: 2.6, h: 0.25, c: 'wood' }); [[-1.05, 1.05], [1.05, 1.05], [1.05, -1.05]].forEach(([u, v]) => k.dot('z', { at: 0.45, u, v, r: 0.13, c: 'metal' }));
    k.cyl({ z: 0.45, r: 1.05, h: 0.45, c: 'accent' }); k.cyl({ z: 0.9, r: 0.85, r2: 0.78, h: s.pressed ? 0.12 : 0.5, c: 'primary' });
  });
  D.prop('lamp', (k, s) => {
    k.cyl({ r: 0.6, h: 0.2, c: 'stone' }); k.cyl({ z: 0.2, r: 0.09, h: 2.3, c: 'metal' });
    if (s.lit) k.glow({ z: 2.75, r: 1.9 }); k.ball({ z: 2.75, r: 0.42, c: s.lit ? 'light' : 'glass' }); k.cyl({ z: 3.05, r: 0.5, r2: 0.12, h: 0.35, c: 'primary' });
  });
  D.prop('stall', (k) => { // a market counter with a striped awning
    k.box({ w: 3.6, d: 2.8, h: 0.2, c: 'stone' }); [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1]].forEach(([x, y]) => k.box({ x, y, z: 0.2, w: 0.16, d: 0.16, h: 2.5, c: 'wood' }));
    k.box({ x: 0, y: 0.75, z: 0.2, w: 3.1, d: 0.8, h: 1.1, c: 'wood' }); for (let i = 0; i < 5; i++) k.face('y', { at: 1.15, u: -1.2 + i * 0.6, v: 0.72, w: 0.42, h: 0.6, c: i % 2 ? 'accent' : 'primary' });
    k.box({ x: 1.5, y: 1.1, z: 0.2, w: 0.16, d: 0.16, h: 2.5, c: 'wood' });
    for (let i = 0; i < 6; i++) k.box({ x: -1.5 + i * 0.6, y: 0, z: 2.7, w: 0.6, d: 2.8, h: 0.24, c: i % 2 ? 'wall' : 'primary' });
    k.drape({ z: 2.94, w: 3.6, d: 2.8 });
  });
  D.prop('kettle', (k, s) => { // s.on
    k.box({ w: 2.3, d: 2.3, h: 0.2, c: 'stone' }); k.box({ z: 0.2, w: 1.9, d: 1.9, h: 0.3, c: 'machine' }); k.dot('y', { at: 0.95, u: 0.6, v: 0.35, r: 0.1, c: s.on ? 'good' : 'neutral' });
    if (s.on) k.anim('blink', () => k.cyl({ z: 0.5, r: 0.92, h: 0.08, c: 'hot' }), { speed: 2 });
    k.tube([[0.45, -0.45, 0.95], [1, -1, 1.65]], { r: 0.11, c: 'metal' }); k.cyl({ z: 0.58, r: 0.78, r2: 0.5, h: 1.25, c: 'metal' }); k.ball({ z: 1.92, r: 0.13, c: 'ink' });
    k.tube([[-0.38, 0.38, 1.75], [-0.34, 0.34, 2.45], [0.34, -0.34, 2.45], [0.38, -0.38, 1.75]], { r: 0.07, c: 'primary' });
    if (s.on) [0, 0.5, 1].forEach((d) => k.anim('steam', () => k.ball({ x: 1.05, y: -1.05, z: 2, r: 0.2, c: 'cloud' }), { delay: d }));
  });

  /* packets: tiny SVGs centred on 0,0. A flow can also name any prop as its kind. */
  const ln = 'stroke="var(--s-ink)" stroke-width="1.3" stroke-linejoin="round"';
  D.packet('message', `<rect x="-8" y="-5.5" width="16" height="11" rx="1.6" style="fill:var(--s-cloud)" ${ln}/><path d="M-8 -4.5 0 1.6 8 -4.5" fill="none" ${ln}/>`);
  D.packet('sealed', `<rect x="-8" y="-5.5" width="16" height="11" rx="1.6" style="fill:var(--s-good)" ${ln}/><rect x="-2.8" y="-1" width="5.6" height="4.4" rx="1" style="fill:var(--s-cloud)" ${ln}/><path d="M-1.6 -1v-1.2a1.6 1.6 0 0 1 3.2 0V-1" fill="none" ${ln}/>`);
  D.packet('energy', `<circle r="7" style="fill:var(--s-light)" opacity=".35"/><path d="M1.4 -7.5 -4.4 1h3.6L-1.4 7.5 4.4 -1H.8z" style="fill:var(--s-light)" ${ln}/>`);
  D.packet('coin', `<circle r="6" style="fill:var(--s-light)" ${ln}/><circle r="3.2" fill="none" ${ln}/>`);
  D.packet('ping', `<circle r="4" style="fill:var(--s-primary)" ${ln}/>`);
  D.packet('parcel', `<path d="M0 -8 8 -4V4L0 8-8 4V-4z" style="fill:var(--s-wood)" ${ln}/><path d="M-8 -4 0 0 8 -4M0 0V8" fill="none" ${ln}/>`);
  D.packet('cup', `<path d="M-5 -5H5L3.6 6h-7.2z" style="fill:var(--s-wood)" ${ln}/><ellipse cy="-5" rx="5" ry="2" style="fill:var(--s-accent)" ${ln}/>`);
})(typeof window !== 'undefined' ? window.Diorama : globalThis.Diorama);
