/* Stage: diffs scenes, moves entities and packets, lays out labels. Renderers fill in the drawing:
   IsoStage (SVG, below) and ThreeStage (stage-three.js) implement the same small set of methods. */
(function (D) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, cls, parent, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; if (parent) parent.appendChild(n); return n; };
  D.el = el;

  D.Stage = class {
    constructor(host, { onAct = () => {}, onFrame = () => {} } = {}) {
      Object.assign(this, { host, onAct, onFrame, ents: new Map(), links: new Map(), flows: new Map(), packets: [], paused: false, zoomBy: 1, panBy: [0, 0], frameBox: null, dirty: true });
      this.world = el('div', 'stage-world', host);
      this.labels = el('div', 'stage-labels', host);
      this.init();
      this.ro = new ResizeObserver(() => this.refit()); this.ro.observe(host);
      this.gestures();
      this.last = performance.now();
      const loop = (t) => { if (this.dead) return; this.tick(Math.min(0.05, (t - this.last) / 1000)); this.last = t; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    destroy() { this.dead = true; this.ro.disconnect(); this.host.replaceChildren(); }
    get size() { return [this.host.clientWidth || 1, this.host.clientHeight || 1]; }

    setTheme(theme) { this.theme = theme; for (const e of this.ents.values()) { e.key = ''; } if (this.scene) this.setScene(this.scene); }

    setScene(scene) {
      this.scene = scene;
      for (const [id, e] of this.ents) if (!scene.entities[id]) { this.removeEnt(e); e.lab && e.lab.remove(); e.top && e.top.remove(); this.ents.delete(id); }
      for (const [id, spec] of Object.entries(scene.entities)) {
        const at = [spec.at[0], spec.at[1], spec.at[2] || 0]; let e = this.ents.get(id);
        if (!e) { e = { id, pos: at.slice(), fresh: true }; this.ents.set(id, e); }
        e.to = at; e.spec = spec;
        const { at: _a, label, tags, tone, act, dim, ...look } = spec, key = JSON.stringify(look);
        if (key !== e.key) { e.key = key; this.drawEnt(e); }
        this.drawLabel(e);
        this.placeEnt(e); e.fresh = false;
      }
      this.sortEnts([...this.ents.values()].sort((a, b) => a.to[0] + a.to[1] - b.to[0] - b.to[1]));
      for (const [id, l] of this.links) if (!scene.links[id]) { this.removeLink(l); l.lab && l.lab.remove(); this.links.delete(id); }
      for (const [id, spec] of Object.entries(scene.links)) {
        let l = this.links.get(id); const key = JSON.stringify(spec) + (this.theme && this.theme.id);
        if (!l) this.links.set(id, (l = { id }));
        if (l.key !== key) {
          l.key = key; l.spec = spec; l.stale = true;
          if (spec.label && !l.lab) l.lab = el('span', 'lab lab--link', this.labels);
          if (l.lab) { l.lab.innerHTML = spec.label || ''; l.lab.dataset.tone = spec.tone || ''; l.lab.hidden = !spec.label; }
        }
      }
      for (const id of [...this.flows.keys()]) if (!scene.flows[id]) this.flows.delete(id);
      for (const [id, spec] of Object.entries(scene.flows)) { const f = this.flows.get(id) || { acc: 0.7 }; f.spec = spec; this.flows.set(id, f); }
      this.packets = this.packets.filter((p) => p.route.every((r) => this.links.has(r.id)) && this.flows.has(p.flow) ? true : (this.removePacket(p), false));
      // a paused stage must still show which flows are running
      const live = [...this.flows].map(([id, f]) => id + (f.spec.rate === 0 ? 0 : 1)).join();
      if (this.paused && live !== this.live) this.reseed = true; this.live = live; this.dirty = true;
    }

    drawLabel(e) {
      const s = e.spec, sig = JSON.stringify([s.label, s.tone, s.act, s.dim]);
      if (sig !== e.labSig) {
        e.labSig = sig; const tag = s.act ? 'BUTTON' : 'SPAN';
        if (e.lab && (!s.label || e.lab.tagName !== tag)) { e.lab.remove(); e.lab = null; }
        if (s.label) { // update in place, so a focused button keeps focus
          if (!e.lab) { e.lab = el(tag.toLowerCase(), 'lab lab--ent', this.labels); if (s.act) { e.lab.type = 'button'; this.bindAct(e.lab, () => e.spec.act); } }
          if (e.lab.innerHTML !== s.label) e.lab.innerHTML = s.label; e.lab.dataset.tone = s.tone || ''; e.lab.classList.toggle('is-dim', !!s.dim);
        }
      }
      const ts = JSON.stringify(s.tags || []);
      if (ts !== e.tagSig) { e.tagSig = ts; if (e.top) e.top.remove(); e.top = null; if (s.tags && s.tags.length) e.top = el('div', 'lab-tags', this.labels, s.tags.map((t) => `<span class="lab lab--tag" data-tone="${t.tone || ''}">${t.text}</span>`).join('')); }
    }
    bindAct(node, get) { // hold / toggle / tap, for pointer and keyboard alike
      let held = null;
      const down = (ev) => { const on = get(); if (!on) return; if (on.hold) { held = on.hold; this.onAct('hold', held, true); if (ev.pointerId != null && node.setPointerCapture) node.setPointerCapture(ev.pointerId); } };
      const up = () => { if (held) { this.onAct('hold', held, false); held = null; } };
      node.addEventListener('pointerdown', (ev) => { if (ev.button) return; ev.stopPropagation(); down(ev); });
      ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((t) => node.addEventListener(t, up));
      node.addEventListener('click', () => { const on = get(); if (on && on.toggle) this.onAct('toggle', on.toggle); if (on && on.tap) this.onAct('tap', on.tap); });
      node.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat && get() && get().hold) { ev.preventDefault(); down(ev); } });
      node.addEventListener('keyup', up);
    }

    /* camera */
    linkCorners() { return this.frameScenes.flatMap((s) => Object.values(s.links).flatMap((l) => D.linkPoints(l, { pos: s.entities[l.from].at, foot: 0 }, { pos: s.entities[l.to].at, foot: 0 }))); }
    frame(scenes) { this.frameScenes = scenes; this.zoomBy = 1; this.panBy = [0, 0]; this.refit(); }
    refit() { if (!this.frameScenes) return; this.fit(); this.dirty = true; }
    zoom(f) { this.zoomBy = Math.max(0.5, Math.min(4, this.zoomBy * f)); this.host.classList.toggle('is-zoomed', this.zoomBy > 1.01); this.refit(); }
    pan(dx, dy) { this.panBy[0] += dx; this.panBy[1] += dy; this.refit(); }
    reset() { this.zoomBy = 1; this.panBy = [0, 0]; this.turnBy = 0; this.host.classList.remove('is-zoomed'); this.refit(); }
    gestures() {
      let from = null;
      this.host.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button,input,a')) return; if (e.pointerType === 'touch' && this.zoomBy <= 1.01) return; from = [e.clientX, e.clientY]; this.host.setPointerCapture(e.pointerId); this.host.classList.add('is-panning'); });
      this.host.addEventListener('pointermove', (e) => { if (!from) return; this.drag(e.clientX - from[0], e.clientY - from[1], e.shiftKey); from = [e.clientX, e.clientY]; });
      ['pointerup', 'pointercancel'].forEach((t) => this.host.addEventListener(t, () => { from = null; this.host.classList.remove('is-panning'); }));
      this.host.addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.004)); }, { passive: false });
    }
    drag(dx, dy) { this.pan(dx, dy); }

    /* time */
    pause(b) { this.paused = b; this.host.classList.toggle('is-paused', b); }
    replay() { this.packets.forEach((p) => this.removePacket(p)); this.packets = []; for (const f of this.flows.values()) f.acc = 0.95; }
    seed() { for (let i = 0; i < 40; i++) this.stepPackets(0.05); } // so a paused stage still shows traffic
    tick(dt) {
      const moving = new Set();
      for (const e of this.ents.values()) {
        const d = e.to.map((v, i) => v - e.pos[i]);
        if (Math.hypot(...d) > 0.004) { const t = this.still ? 1 : 1 - Math.exp(-dt * 7); e.pos = e.pos.map((v, i) => v + d[i] * t); this.placeEnt(e); moving.add(e.id); }
      }
      for (const l of this.links.values()) if (l.stale || moving.has(l.spec.from) || moving.has(l.spec.to)) {
        const A = this.ents.get(l.spec.from), B = this.ents.get(l.spec.to); if (!A || !B) continue;
        l.pts = D.linkPoints(l.spec, A, B); l.m = D.measure(l.pts); this.drawLink(l); l.stale = false; this.dirty = true;
      }
      if (this.reseed) { this.reseed = false; this.replay(); this.seed(); }
      if (!this.paused) this.stepPackets(dt);
      this.onFrame(dt);
      this.render(dt);
      if (moving.size || this.dirty) { this.layoutLabels(); this.dirty = false; }
    }
    stepPackets(dt) {
      for (const [id, f] of this.flows) {
        f.acc += dt * (f.spec.rate ?? 0.6);
        while (f.acc >= 1) { f.acc -= 1;
          const route = f.spec.route.map((r) => ({ id: r.replace(/^-/, ''), rev: r[0] === '-' }));
          if (this.packets.length < 80 && route.every((r) => (this.links.get(r.id) || {}).m)) this.packets.push(this.makePacket({ flow: id, kind: f.spec.kind || 'ping', route, seg: 0, d: 0, bounce: f.spec.bounce, speed: f.spec.speed || 1 }));
        }
      }
      this.packets = this.packets.filter((p) => {
        const r = p.route[p.seg], l = this.links.get(r.id); if (!l || !l.m) { this.removePacket(p); return false; }
        p.d += dt * 3.4 * p.speed;
        if (p.d >= l.m.len) {
          p.d = 0; p.seg++;
          if (p.seg >= p.route.length) { if (!p.bounce) { this.removePacket(p); return false; } p.bounce = false; p.seg = 0; p.route = p.route.slice().reverse().map((q) => ({ id: q.id, rev: !q.rev })); }
          return true;
        }
        const w = l.m.at(r.rev ? l.m.len - p.d : p.d); p.fade = Math.min(1, p.d * 4, (l.m.len - p.d) * 4); this.placePacket(p, w); return true;
      });
    }

    /* labels are HTML: readable at any zoom, selectable, focusable */
    layoutLabels() {
      const [W, H] = this.size, o = this.host.getBoundingClientRect(), above = this.theme && this.theme.labels === 'above';
      const placed = (this.avoid || []).filter((n) => n.offsetWidth).map((n) => { const q = n.getBoundingClientRect(); return { x0: q.left - o.left, x1: q.right - o.left, y0: q.top - o.top, y1: q.bottom - o.top, hud: q.top - o.top < H / 2 ? 1 : -1 }; });
      const put = (node, x, y, dir) => { // dir +1 pushes down, -1 up
        const w = node.offsetWidth, h = node.offsetHeight; x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
        let r = { x0: x - w / 2, x1: x + w / 2, y0: dir > 0 ? y : y - h };
        for (let n = 0; n < 6; n++) { const hit = placed.find((q) => r.x0 < q.x1 + 4 && r.x1 > q.x0 - 4 && r.y0 < q.y1 + 3 && r.y0 + h > q.y0 - 3); if (!hit) break; if (hit.hud) dir = hit.hud; r.y0 = dir > 0 ? hit.y1 + 4 : hit.y0 - h - 4; }
        r.y0 = Math.max(4, Math.min(H - h - 4, r.y0)); r.y1 = r.y0 + h; placed.push(r);
        node.style.transform = `translate(${Math.round(r.x0)}px,${Math.round(r.y0)}px)`; return r;
      };
      const list = [...this.ents.values()].map((e) => ({ e, b: this.screenBox(e) })).sort((a, b) => (above ? b.b.y0 - a.b.y0 : a.b.y1 - b.b.y1));
      for (const { e, b } of list) if (e.lab) {
        const r = above ? put(e.lab, b.cx, b.y0 - 14, -1) : put(e.lab, b.cx, b.y1 + 5, 1);
        e.lab.style.setProperty('--lead', above ? Math.max(0, Math.round(b.y0 - r.y1 + 6)) + 'px' : '0px'); b.y0 = above ? Math.min(b.y0, r.y0 + 8) : b.y0;
      }
      for (const { e, b } of list) if (e.top) put(e.top, b.cx, b.y0 - 6, -1);
      for (const l of this.links.values()) if (l.lab && !l.lab.hidden && l.m) { const q = this.project(l.m.at(l.m.len / 2)); put(l.lab, q[0], q[1] - l.lab.offsetHeight / 2, 1); }
    }
  };

  /* ================= SVG isometric renderer ================= */
  D.IsoStage = class extends D.Stage {
    init() {
      this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('class', 'stage-svg'); this.svg.setAttribute('aria-hidden', 'true'); this.world.appendChild(this.svg);
      const id = 'fade' + Math.random().toString(36).slice(2, 7); let grid = '';
      for (let i = -24; i <= 24; i += 1.5) { const a = D.iso(i, -24), b = D.iso(i, 24), c = D.iso(-24, i), d = D.iso(24, i); grid += `M${a.map(Math.round)}L${b.map(Math.round)}M${c.map(Math.round)}L${d.map(Math.round)}`; }
      this.svg.innerHTML = `<defs><radialGradient id="${id}g"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="${id}" maskUnits="userSpaceOnUse" x="-520" y="-330" width="1040" height="660"><ellipse rx="520" ry="330" fill="url(#${id}g)"/></mask><radialGradient id="${id}s"><stop offset=".3" stop-color="#000" stop-opacity=".9"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
        <g class="cam"><path class="grid" d="${grid}" mask="url(#${id})"/><g class="shadows"></g><g class="links"></g><g class="ents"></g><g class="packets"></g></g>`;
      this.shadowFill = `url(#${id}s)`; const q = (s) => this.svg.querySelector(s);
      this.cam = q('.cam'); this.G = { grid: q('.grid'), sh: q('.shadows'), links: q('.links'), ents: q('.ents'), pk: q('.packets') };
    }
    g(cls, parent) { const n = document.createElementNS(NS, 'g'); n.setAttribute('class', cls); parent.appendChild(n); return n; }
    drawEnt(e) {
      const { svg, box, foot } = D.draw(e.spec.prop, e.spec, this.theme);
      if (!e.node) { e.node = this.g('ent', this.G.ents); e.inner = this.g('ent-in is-new', e.node); setTimeout(() => e.inner.classList.remove('is-new'), 700); e.sh = this.g('shadow', this.G.sh); this.bindAct(e.node, () => e.spec.act); }
      e.inner.innerHTML = svg; e.box = box; if (e.foot !== foot) { e.foot = foot; for (const l of this.links.values()) if (l.spec && (l.spec.from === e.id || l.spec.to === e.id)) l.stale = true; }
      const f = Math.max(0.5, foot || 0.6); e.sh.innerHTML = (e.to[2] > 1) ? '' : `<ellipse cx="${-f * 7}" cy="${f * 3}" rx="${f * 40}" ry="${f * 23}" fill="${this.shadowFill}"/>`;
    }
    placeEnt(e) {
      const [x, y] = D.iso(...e.pos), g = D.iso(e.pos[0], e.pos[1], 0); e.node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); e.sh.setAttribute('transform', `translate(${g[0].toFixed(1)} ${g[1].toFixed(1)})`);
      e.node.classList.toggle('is-act', !!e.spec.act); e.node.classList.toggle('is-dim', !!e.spec.dim); e.node.dataset.tone = e.spec.tone || '';
    }
    sortEnts(list) { let prev = null; for (const e of list) { const want = prev ? prev.nextSibling : this.G.ents.firstChild; if (want !== e.node) this.G.ents.insertBefore(e.node, want); prev = e.node; } }
    removeEnt(e) { e.node.classList.add('is-out'); e.sh.remove(); const n = e.node; setTimeout(() => n.remove(), 260); }
    drawLink(l) {
      if (!l.node) l.node = this.g('link', this.G.links);
      const s = l.spec, p = l.pts.map((q) => D.iso(...q)), d = 'M' + p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L');
      const c = s.color ? (/^#|var|rgb/.test(s.color) ? s.color : `var(--s-${s.color})`) : s.tone ? `var(--${s.tone})` : 'var(--link, var(--ink))';
      let h = '';
      if (s.style === 'pipe') h = `<path d="${d}" class="pipe-ink"/><path d="${d}" class="pipe" style="stroke:${!s.color && !s.tone ? 'var(--s-wire)' : c}"/><path d="${d}" class="pipe-hi"/>`;
      else {
        h = `<path d="${d}" class="wire${s.style === 'dashed' ? ' is-dashed' : ''}" style="stroke:${c}"/>`;
        const head = (a, b) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3; return `<path d="M1 0-8-4.2-6 0-8 4.2Z" transform="translate(${b[0].toFixed(1)} ${b[1].toFixed(1)}) rotate(${t.toFixed(1)})" style="fill:${c}"/>`; };
        const n = p.length; if (s.heads !== 'none') h += head(p[n - 2], p[n - 1]); if (s.heads === 'both') h += head(p[1], p[0]);
      }
      if (s.cut) { const m = D.iso(...l.m.at(l.m.len / 2)); h += `<g transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)})"><circle r="9" class="cut-bg"/><path d="M-4-4 4 4M4-4-4 4" class="cut-x"/></g>`; }
      l.node.setAttribute('class', `link${s.cut ? ' is-cut' : ''}${s.dim ? ' is-dim' : ''}`); l.node.innerHTML = h;
    }
    removeLink(l) { l.node && l.node.remove(); }
    makePacket(p) { p.node = this.g('packet', this.G.pk); p.node.innerHTML = D.packets[p.kind] || `<g transform="scale(.55)">${D.draw(p.kind, {}, this.theme).svg}</g>`; return p; }
    placePacket(p, w) { const q = D.iso(...w); p.node.setAttribute('transform', `translate(${q[0].toFixed(1)} ${(q[1] - 3).toFixed(1)})`); p.node.style.opacity = p.fade; }
    removePacket(p) { p.node.remove(); }
    render() {}
    project(w) { const q = D.iso(...w); return [q[0] * this.k + this.ox, q[1] * this.k + this.oy]; }
    screenBox(e) { const o = this.project(e.pos), b = e.box; return { cx: o[0] + ((b[0] + b[2]) / 2) * this.k, y0: o[1] + b[1] * this.k, y1: o[1] + b[3] * this.k }; }
    fit() {
      const [W, H] = this.size, b = [1e9, 1e9, -1e9, -1e9], small = W < 560;
      for (const s of this.frameScenes) for (const e of Object.values(s.entities)) { const o = D.iso(...e.at), q = D.draw(e.prop, e, this.theme).box; b[0] = Math.min(b[0], o[0] + q[0]); b[1] = Math.min(b[1], o[1] + q[1]); b[2] = Math.max(b[2], o[0] + q[2]); b[3] = Math.max(b[3], o[1] + q[3]); }
      for (const q of this.linkCorners()) { const o = D.iso(...q); b[0] = Math.min(b[0], o[0] - 6); b[1] = Math.min(b[1], o[1] - 6); b[2] = Math.max(b[2], o[0] + 6); b[3] = Math.max(b[3], o[1] + 6); }
      const above = this.theme && this.theme.labels === 'above', side = small ? 14 : 52;
      const pad = { t: (this.padTop ?? 56) + (above ? 26 : 0), b: (above ? 14 : 34) + (this.padBottom ?? 40), l: side, r: side };
      const base = Math.min((W - pad.l - pad.r) / (b[2] - b[0]), (H - pad.t - pad.b) / (b[3] - b[1]), 2.1);
      this.k = Math.max(0.2, base) * this.zoomBy;
      const cx = (pad.l + W - pad.r) / 2 + this.panBy[0], cy = (pad.t + H - pad.b) / 2 + this.panBy[1];
      this.ox = cx - ((b[0] + b[2]) / 2) * this.k; this.oy = cy - ((b[1] + b[3]) / 2) * this.k;
      this.cam.setAttribute('transform', `translate(${this.ox.toFixed(1)} ${this.oy.toFixed(1)}) scale(${this.k.toFixed(4)})`);
      this.G.grid.setAttribute('transform', `translate(${((b[0] + b[2]) / 2).toFixed(0)} ${((b[1] + b[3]) / 2).toFixed(0)})`);
    }
  };
})(window.Diorama);
