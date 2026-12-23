/* App shell: routing, steps, controls, tabs, progress, themes. Everything visible comes from
   the lesson data and the theme object; this file should not need edits for a new app. */
(function (D) {
  const el = D.el, store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(D.ns + k)); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(D.ns + k, JSON.stringify(v)); } catch { /* private mode: keep going without saving */ } },
  };
  const I = {
    prev: 'M14.5 5.5 8 12l6.5 6.5', next: 'M9.5 5.5 16 12l-6.5 6.5', replay: 'M5 10.5A7.4 7.4 0 1 1 6.6 16.6M4.6 5v5.6h5.6', pause: 'M8.5 5.5v13M15.5 5.5v13', play: 'M8 5.5 18.5 12 8 18.5z',
    plus: 'M12 5.5v13M5.5 12h13', minus: 'M5.5 12h13', centre: 'M12 4.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4M12 2v5M12 17v5M2 12h5M17 12h5', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4', moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
    brush: 'M4 20c3 0 4.5-1 4.5-3.2A2.3 2.3 0 0 0 4 16.6C4 18.5 3 19.5 4 20zM8.5 14.5 18.5 4.5l1.5 1.5-9.5 10.5', check: 'M5.5 12.5 10 17l8.5-10', home: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9',
    tip: 'M9.5 18h5M10 21h4M12 3a6 6 0 0 0-3.5 10.8c.7.6 1 1.2 1 2.2h5c0-1 .3-1.6 1-2.2A6 6 0 0 0 12 3z', warn: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17v.3', fact: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 11v5.5M12 7.6v.3',
  };
  const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  const WORDS = { lessons: 'Lessons', lesson: 'Lesson', step: 'Step', of: 'of', next: 'Next', back: 'Back', nextLesson: 'Next lesson', finish: 'Start again', goals: 'You’ll learn', timeline: 'In this lesson', changed: 'What changed', play: 'Try it', guide: 'Guide', progress: 'Progress', replay: 'Replay', pause: 'Pause', resume: 'Play', theme: 'Theme', min: 'min', steps: 'steps' };

  /* ---------- themes: tokens to CSS variables ---------- */
  const DEPTH = {
    drop: { '--btn-bd': '1.5px solid var(--ink)', '--btn-sh': '0 2.5px 0 var(--drop)', '--card-sh': '0 14px 30px -26px var(--shade)' },
    soft: { '--btn-bd': '1.5px solid var(--line)', '--btn-sh': '0 5px 12px -7px var(--shade)', '--card-sh': '0 12px 26px -18px var(--shade)' },
    flat: { '--btn-bd': '1.5px solid var(--line)', '--btn-sh': 'none', '--card-sh': 'none' },
    glow: { '--btn-bd': '1.5px solid var(--primary)', '--btn-sh': '0 0 14px -3px var(--primary)', '--card-sh': '0 0 34px -20px var(--primary)' },
  };
  D.themeVars = function (t, mode) {
    const m = t.modes[mode] || Object.values(t.modes)[0], v = {};
    for (const [k, c] of Object.entries(m)) if (k !== 'scene') v['--' + k] = c;
    for (const [k, c] of Object.entries({ ...t.scene, ...m.scene })) v['--s-' + k] = c;
    const s = t.shape || {}, f = t.fonts || {};
    return { ...v, '--drop': m.drop || m.ink, '--shade': m.shade || 'rgb(60 40 20 / .5)', '--radius': (s.radius ?? 12) + 'px', '--r-m': Math.round((s.radius ?? 12) * 0.7) + 'px', '--r-s': Math.round((s.radius ?? 12) * 0.35) + 'px', '--r-full': '99px', '--btn-r': (s.button ?? 9) + 'px', '--ink-w': s.ink ?? 1.5, '--f-display': f.display, '--f-body': f.body, '--f-mono': f.mono || 'ui-monospace, Menlo, monospace', '--caps': s.caps ? 'uppercase' : 'none', '--track': s.caps ? '.04em' : '0', ...DEPTH[s.depth || 'soft'] };
  };

  D.mount = function (root, cfg) {
    D.ns = `diorama:${cfg.id || 'app'}:`;
    const lessons = cfg.lessons || D.lessons, ids = (cfg.themes || Object.keys(D.themes)).filter((t) => D.themes[t]);
    if (!lessons.length) throw new Error('Diorama.mount: no lessons. Load a content file that calls Diorama.lesson({...}).');
    if (!ids.length) throw new Error('Diorama.mount: no themes. Load a theme file that calls Diorama.theme(id, {...}).');
    const Q = new URLSearchParams(location.search), H = document.documentElement, S = {};
    const pick = (...c) => c.find((x) => x && ids.includes(x)) || ids[0];
    let theme, mode, words, li = -1, si = 0, state = {}, held = {}, tab = 0, scene, sig = '', halted = false; const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let playing = !still;
    const done = new Set(store.get('done', []));

    root.classList.add('diorama');
    root.innerHTML = `<div class="ambient" aria-hidden="true"></div>
      <header class="brand"><div class="decor decor--band" aria-hidden="true"></div><a class="brand-mark" href="#/${lessons[0].id}/1" aria-label="${D.esc(cfg.brand.name)}"></a><div class="brand-txt"><h1>${cfg.brand.name}</h1><p>${cfg.brand.tagline || ''}</p></div></header>
      <div class="status"><span class="status-l"></span><span class="bar"><i></i></span><b class="status-n"></b></div>
      <div class="tools"><button class="tool t-home" type="button"></button><button class="tool t-theme" type="button" aria-haspopup="menu" aria-expanded="false">${icon('brush')}</button><button class="tool t-mode" type="button"></button><div class="menu" role="menu" hidden></div><div class="decor decor--rail" aria-hidden="true"></div></div>
      <nav class="tree card"></nav>
      <div class="head"><div><p class="crumb"></p><h2></h2><p class="sum"></p></div><div class="pills"></div></div>
      <main class="stage card"><div class="decor decor--back" aria-hidden="true"></div><div class="stage-host"></div><div class="weather" aria-hidden="true"></div><div class="decor decor--left" aria-hidden="true"></div><div class="decor decor--right" aria-hidden="true"></div>
        <div class="metrics" aria-live="off"></div><div class="play-ctl"><button class="btn b-replay" type="button"></button><button class="btn b-pause" type="button"></button></div>
        <div class="viewbar" role="toolbar" aria-label="View"><button type="button" data-v="turnL" aria-label="Turn left" hidden>${icon('replay')}</button><button type="button" data-v="turnR" aria-label="Turn right" hidden><span class="flip">${icon('replay')}</span></button><button type="button" data-v="out" aria-label="Zoom out">${icon('minus')}</button><button type="button" data-v="in" aria-label="Zoom in">${icon('plus')}</button><button type="button" data-v="reset" aria-label="Centre the view">${icon('centre')}</button></div><div class="legend"></div></main>
      <aside class="guide card"><div class="tabs" role="tablist"></div><div class="guide-body"></div>${cfg.note ? `<p class="fine">${cfg.note}</p>` : ''}<div class="guide-nav"><button class="btn b-back" type="button"></button><button class="btn btn--main b-next" type="button"></button></div></aside>
      <section class="time card"><div class="time-h"><b></b><span></span></div><ol></ol></section>
      <section class="goals card"><b></b><ul></ul></section>
      <nav class="shelf"><b class="shelf-h"></b><div class="shelf-row"></div></nav><p class="sr" aria-live="polite"></p>`;
    const $ = (s) => root.querySelector(s), W = (k) => words[k];

    const Renderer = cfg.renderer === 'three' ? D.ThreeStage : D.IsoStage;
    if (!Renderer) throw new Error('renderer "three" needs engine/stage-three.js loaded before mount (see references/three-renderer.md).');
    const stage = new Renderer($('.stage-host'), {
      onAct(kind, key, v) { if (kind === 'hold') set({ [key]: v }); else if (kind === 'toggle') set({ [key]: !state[key] }); else set(typeof key === 'string' ? { [key]: (state[key] || 0) + 1 } : key); },
      onFrame(dt) { const L = lessons[li]; if (L && L.tick && !halted) { const p = L.tick(state, dt, si); if (p) { state = { ...state, ...p }; draw(); syncControls(); } } },
    });
    stage.still = still; // reduced motion: nothing glides or flows by itself, but the simulation still answers the reader
    if (stage.turn) root.querySelectorAll('[data-v^=turn]').forEach((b) => (b.hidden = false));

    /* ---------- state ---------- */
    function set(patch) { state = { ...state, ...patch }; draw(); syncControls(); }
    function draw() {
      const L = lessons[li]; scene = D.fold(L, si, state); const now = JSON.stringify(scene);
      if (now === sig) return; sig = now; drawMetrics(L); stage.avoid = [...root.querySelectorAll('.metric, .play-ctl .btn, .viewbar')]; stage.setScene(scene);
    }
    function drawMetrics(L) {
      const box = $('.metrics'), list = (L.metrics || []).filter((m) => scene.metrics[m.id] != null);
      const key = L.id + list.map((m) => m.id); if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = list.map((m) => `<div class="metric"><span>${m.label}</span><b></b></div>`).join(''); }
      list.forEach((m, i) => { const raw = scene.metrics[m.id], o = raw && typeof raw === 'object' ? raw : { v: raw }, n = box.children[i], b = n.querySelector('b'); n.dataset.level = o.level || ''; if (b.innerHTML !== String(o.v)) { b.innerHTML = o.v; if (playing && !L.tick) { n.classList.remove('is-hit'); n.offsetWidth; n.classList.add('is-hit'); } } });
      const top = (list.length ? box.offsetHeight : 36) + 22; if (Math.abs(top - (stage.padTop || 0)) > 3) { stage.padTop = top; stage.refit(); } // metrics may wrap on phones
    }

    /* ---------- controls ---------- */
    const visible = (c) => !c.steps || c.steps.includes(si + 1);
    function controlsHTML(L) {
      const cs = (L.controls || []).filter(visible); if (!cs.length) return '';
      return `<div class="play"><b>${(L.play && L.play.title) || W('play')}</b>${L.play && L.play.text ? `<p>${L.play.text}</p>` : ''}<div class="ctls">${cs.map((c) => {
        const a = `data-c="${c.id}"`;
        if (c.type === 'slider') return `<label class="ctl ctl--range"><span>${c.label}<output></output></span><input type="range" ${a} min="${c.min}" max="${c.max}" step="${c.step || 1}"></label>`;
        if (c.type === 'choice') return `<div class="ctl seg" role="radiogroup" aria-label="${D.esc(c.label)}"><span>${c.label}</span>${c.options.map((o, i) => `<button type="button" role="radio" ${a} data-i="${i}">${o.label}</button>`).join('')}</div>`;
        return `<button class="btn ctl${c.main ? ' btn--main' : ''}" type="button" ${a}></button>`;
      }).join('')}</div></div>`;
    }
    function bindControls(L) {
      const box = $('.play'); if (!box) return;
      for (const c of L.controls.filter(visible)) for (const n of box.querySelectorAll(`[data-c="${c.id}"]`)) {
        if (c.type === 'slider') n.addEventListener('input', () => set({ [c.id]: +n.value }));
        else if (c.type === 'choice') n.addEventListener('click', () => set({ [c.id]: c.options[+n.dataset.i].v }));
        else if (c.type === 'hold') stage.bindAct(n, () => ({ hold: c.id }));
        else if (c.type === 'button') n.addEventListener('click', () => set(typeof c.set === 'function' ? c.set(state) : c.set));
        else n.addEventListener('click', () => set({ [c.id]: !state[c.id] }));
      }
      syncControls();
    }
    function syncControls() {
      const L = lessons[li], box = $('.play'); if (!box || !L.controls) return;
      for (const c of L.controls.filter(visible)) for (const n of box.querySelectorAll(`[data-c="${c.id}"]`)) {
        const v = state[c.id];
        if (c.type === 'slider') { if (+n.value !== +v) n.value = v; n.style.setProperty('--p', ((v - c.min) / (c.max - c.min)) * 100 + '%'); const t = c.format ? c.format(v) : `${v}${c.unit || ''}`, o = n.parentNode.querySelector('output'); if (o.textContent !== t) o.textContent = t; n.setAttribute('aria-valuetext', t); }
        else if (c.type === 'choice') n.setAttribute('aria-checked', String(c.options[+n.dataset.i].v === v));
        else { const t = v && c.labelOn ? c.labelOn : c.label; if (n.innerHTML !== t) n.innerHTML = t; if (c.type !== 'button') n.setAttribute('aria-pressed', String(!!v)); }
      }
    }

    /* ---------- panels ---------- */
    function drawGuide() {
      const L = lessons[li], s = L.steps[si], extra = L.tabs || [], body = $('.guide-body');
      $('.tabs').innerHTML = extra.length ? [W('guide'), ...extra.map((t) => t.title)].map((t, i) => `<button type="button" role="tab" aria-selected="${i === tab}">${t}</button>`).join('') : '';
      [...$('.tabs').children].forEach((b, i) => b.addEventListener('click', () => { tab = i; drawGuide(); $('.tabs').children[i].focus(); }));
      if (tab) {
        const t = extra[tab - 1];
        body.innerHTML = `<h3>${t.heading || t.title}</h3>${t.intro ? `<p>${t.intro}</p>` : ''}${t.table ? `<table><thead><tr>${t.table.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${t.table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}${t.code ? `<pre><code>${D.esc(t.code)}</code></pre>` : ''}${t.html || ''}`;
      } else {
        const ch = D.changes(L, si), co = s.callout;
        body.innerHTML = `<div class="meta">${L.steps.length > 1 ? `<span>${W('step')} ${si + 1} / ${L.steps.length}</span>` : '<span></span>'}${s.tag ? `<em data-tone="${s.tone || ''}">${s.tag}</em>` : ''}</div><h3>${s.title}</h3>${[].concat(s.body || []).map((p) => (/^<(ul|ol|p|table)/.test(p) ? p : `<p>${p}</p>`)).join('')}
          ${controlsHTML(L)}${co ? `<div class="callout" data-kind="${co.kind || 'tip'}">${icon(co.kind || 'tip')}<div>${co.title ? `<b>${co.title}</b>` : ''}<p>${co.text}</p></div></div>` : ''}
          ${ch.length ? `<div class="changes"><b>${W('changed')}</b><ul>${ch.map((c) => `<li data-op="${c[0]}">${c.replace(/^[+\-~]\s*/, '')}</li>`).join('')}</ul></div>` : ''}`;
        bindControls(L);
      }
      body.scrollTop = 0;
      const last = si === L.steps.length - 1, only = lessons.length === 1;
      $('.b-back').innerHTML = `${icon('prev')}<span>${W('back')}</span>`; $('.b-back').disabled = !si && !li;
      $('.b-next').innerHTML = `<span>${last ? (only ? W('finish') : W('nextLesson')) : `${W('next')}: ${L.steps[si + 1].short || L.steps[si + 1].title}`}</span>${icon('next')}`;
    }
    function drawLesson() {
      const L = lessons[li], T = L.steps.length;
      $('.crumb').textContent = [L.group, lessons.length > 1 && `${W('lesson')} ${li + 1} ${W('of')} ${lessons.length}`].filter(Boolean).join('  /  ');
      $('.head h2').innerHTML = L.title; $('.sum').innerHTML = L.summary || '';
      $('.pills').innerHTML = [L.minutes && `${L.minutes} ${W('min')}`, L.level, T > 1 && `${T} ${W('steps')}`].filter(Boolean).map((p) => `<span>${p}</span>`).join('');
      root.classList.toggle('one-step', T < 2); root.classList.toggle('one-lesson', lessons.length < 2);
      $('.time ol').innerHTML = L.steps.map((s, i) => `<li><button type="button" aria-label="${D.esc(s.title)}"><i>${i + 1}</i><span>${s.short || s.title}</span></button></li>`).join('');
      [...$('.time ol').children].forEach((n, i) => n.firstChild.addEventListener('click', () => go(li, i)));
      $('.legend').innerHTML = (L.legend || []).map((g) => `<span><svg viewBox="-10 -10 20 20" aria-hidden="true">${D.packets[g.kind] || ''}</svg>${g.text}</span>`).join('');
      const groups = []; lessons.forEach((l, i) => { let g = groups.find((x) => x.n === (l.group || '')); if (!g) groups.push((g = { n: l.group || '', l: [] })); g.l.push([l, i]); });
      $('.tree').innerHTML = `<b class="tree-h">${W('lessons')}<small>${lessons.length}</small></b>` + groups.map((g) => `${g.n ? `<h4>${g.n}</h4>` : ''}<ul>${g.l.map(([l, i]) => `<li><a href="#/${l.id}/1" ${i === li ? 'aria-current="page"' : ''} class="${done.has(l.id) ? 'is-done' : ''}">${l.title}</a></li>`).join('')}</ul>`).join('');
      drawShelf();
      stage.padBottom = (L.legend || []).length ? 46 : 34;
      stage.frame(L.steps.map((_, i) => D.fold(L, i, state)));
    }
    function drawShelf() {
      const L = lessons[li]; $('.shelf-h').innerHTML = `${W('lesson')}: ${L.title}`;
      $('.shelf-row').innerHTML = lessons.map((l, i) => `<a href="#/${l.id}/1" ${i === li ? 'aria-current="page"' : ''}>${l.icon ? D.thumb(l.icon, theme, l.iconSpec) : ''}<span>${l.short || l.title}</span></a>`).join('');
      const cur = $('.shelf-row [aria-current]'); if (cur) $('.shelf-row').scrollLeft = cur.offsetLeft - 40;
    }
    function drawStep() {
      const L = lessons[li], T = L.steps.length;
      [...$('.time ol').children].forEach((n, i) => { n.className = i < si ? 'is-past' : i === si ? 'is-now' : ''; n.firstChild.toggleAttribute('aria-current', i === si); });
      $('.time-h b').textContent = W('timeline'); $('.time-h span').textContent = `${W('step')} ${si + 1} ${W('of')} ${T}`;
      const nowEl = $('.time .is-now'); if (nowEl) { const o = $('.time ol'); o.scrollLeft = nowEl.offsetLeft - o.clientWidth / 2 + nowEl.offsetWidth / 2; }
      $('.goals').hidden = !(L.goals || []).length; $('.goals b').textContent = W('goals');
      $('.goals ul').innerHTML = (L.goals || []).map((g) => `<li class="${si + 1 >= g.step ? 'is-met' : ''}">${icon('check')}<span>${g.text}</span></li>`).join('');
      if (si === T - 1 && !done.has(L.id)) { done.add(L.id); store.set('done', [...done]); }
      drawStatus(); tab = 0; drawGuide(); sig = ''; draw(); if (!playing) stage.seed();
      $('.sr').textContent = `${W('step')} ${si + 1}: ${L.steps[si].title}`; document.title = `${L.title} · ${cfg.brand.name}`.replace(/<[^>]+>/g, '');
    }
    function drawStatus() { const n = lessons.filter((l) => done.has(l.id)).length; $('.status-l').textContent = W('progress'); $('.bar i').style.width = (n / lessons.length) * 100 + '%'; $('.status-n').textContent = `${n}/${lessons.length}`; }

    /* ---------- routing: every step has a link ---------- */
    function go(l, s) { location.hash = `#/${lessons[l].id}/${s + 1}`; }
    function route() {
      const [, id, n] = location.hash.split('/'); let l = lessons.findIndex((x) => x.id === id); if (l < 0) l = 0;
      const s = Math.max(0, Math.min(lessons[l].steps.length - 1, (parseInt(n, 10) || 1) - 1)), fresh = l !== li;
      li = l; si = s;
      if (fresh) { state = startState(l, s); sig = ''; stage.replay(); drawLesson(); }
      if (!fresh && lessons[l].steps[s].set) state = { ...state, ...lessons[l].steps[s].set };
      drawStep();
    }
    // a step may carry `set`, a state patch applied when the reader arrives; deep links replay them all
    function startState(l, s) { return Object.assign({}, lessons[l].state, ...lessons[l].steps.slice(0, s + 1).map((x) => x.set || {})); }
    const next = () => (si < lessons[li].steps.length - 1 ? go(li, si + 1) : lessons.length > 1 ? go((li + 1) % lessons.length, 0) : go(li, 0));
    const back = () => (si ? go(li, si - 1) : li && go(li - 1, lessons[li - 1].steps.length - 1));
    function setPlay(b, byReader = true) { playing = b; halted = !b && byReader; root.classList.toggle('is-paused', !b); stage.pause(!b); $('.b-pause').innerHTML = `${icon(b ? 'pause' : 'play')}<span>${W(b ? 'pause' : 'resume')}</span>`; $('.b-pause').setAttribute('aria-pressed', String(!b)); }
    function replay() { state = startState(li, si); sig = ''; stage.replay(); draw(); syncControls(); if (!still) setPlay(true); }

    /* ---------- theme ---------- */
    function setTheme(id, m, save = true) {
      theme = D.themes[id]; if (!theme) throw new Error(`Unknown theme "${id}". Available: ${ids.join(', ')}.`);
      const modes = Object.keys(theme.modes); mode = modes.includes(m) ? m : modes.includes(mode) ? mode : modes[0];
      words = { ...WORDS, ...cfg.words, ...theme.words };
      const st = H.style; for (const k of [...st]) if (k.startsWith('--')) st.removeProperty(k);
      for (const [k, v] of Object.entries(D.themeVars(theme, mode))) st.setProperty(k, v);
      H.dataset.theme = id; H.dataset.mode = mode; H.dataset.labels = theme.labels || 'below'; H.style.colorScheme = mode;
      root.dataset.layout = Q.get('layout') || cfg.layout || theme.layout || 'course';
      let meta = document.querySelector('meta[name=theme-color]'); if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); } meta.content = theme.modes[mode].paper;
      if (theme.fonts && theme.fonts.href && !document.querySelector(`link[data-font="${id}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = theme.fonts.href; l.dataset.font = id; l.onload = () => (stage.dirty = true); document.head.append(l); }
      const d = theme.decor || {}; for (const [slot, k] of [['back', 'backdrop'], ['band', 'band'], ['rail', 'rail'], ['left', 'stageLeft'], ['right', 'stageRight']]) $('.decor--' + slot).innerHTML = d[k] || ''; root.classList.toggle('has-left', !!d.stageLeft);
      const a = theme.ambient; $('.ambient').innerHTML = $('.weather').innerHTML = ''; $(a && a.where === 'stage' ? '.weather' : '.ambient').innerHTML = a ? Array.from({ length: a.count || 18 }, (_, i) => { const r = (n) => ((Math.sin(i * 91.7 + n * 47.3) * 43758.5) % 1 + 1) % 1; return `<i class="amb amb--${a.dir || 'fall'}" style="left:${(r(1) * 100).toFixed(1)}%;--sz:${(a.size || 14) * (0.55 + r(2) * 0.8)}px;--t:${(a.time || 16) * (0.7 + r(3) * 0.8)}s;animation-delay:-${(r(4) * 24).toFixed(1)}s;--o:${(0.35 + r(5) * 0.5).toFixed(2)}">${a.glyph}</i>`; }).join('') : '';
      $('.brand-mark').innerHTML = cfg.brand.mark ? (D.props[cfg.brand.mark] ? D.thumb(cfg.brand.mark, theme, cfg.brand.markSpec) : cfg.brand.mark) : '';
      $('.t-home').innerHTML = icon('home'); $('.t-home').setAttribute('aria-label', lessons[0].title); $('.t-theme').setAttribute('aria-label', W('theme')); $('.t-theme').hidden = ids.length < 2;
      const other = modes.find((x) => x !== mode); $('.t-mode').hidden = !other; $('.t-mode').innerHTML = icon(mode === 'dark' ? 'sun' : 'moon'); $('.t-mode').setAttribute('aria-label', `Switch to ${other} mode`);
      $('.menu').innerHTML = ids.map((t) => `<button type="button" role="menuitemradio" aria-checked="${t === id}" data-t="${t}"><i style="background:${Object.values(D.themes[t].modes)[0].paper}"><u style="background:${Object.values(D.themes[t].modes)[0].primary}"></u></i>${D.themes[t].name}</button>`).join('');
      $('.b-replay').innerHTML = `${icon('replay')}<span>${W('replay')}</span>`; setPlay(playing, halted);
      if (save) { store.set('theme', id); store.set('mode', mode); }
      stage.setTheme(theme); if (li >= 0) { drawLesson(); drawStep(); }
    }
    const menu = (b) => { $('.menu').hidden = !b; $('.t-theme').setAttribute('aria-expanded', String(b)); if (b) $('.menu [aria-checked=true]').focus(); };

    /* ---------- events ---------- */
    $('.b-next').onclick = next; $('.b-back').onclick = back; $('.b-replay').onclick = replay; $('.b-pause').onclick = () => setPlay(!playing);
    $('.t-home').onclick = () => go(0, 0); $('.t-mode').onclick = () => setTheme(theme.id, Object.keys(theme.modes).find((x) => x !== mode));
    $('.t-theme').onclick = () => menu($('.menu').hidden);
    $('.menu').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { setTheme(b.dataset.t); menu(false); $('.t-theme').focus(); } });
    document.addEventListener('pointerdown', (e) => { if (!$('.menu').hidden && !e.target.closest('.menu,.t-theme')) menu(false); });
    $('.viewbar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ({ in: () => stage.zoom(1.25), out: () => stage.zoom(0.8), reset: () => stage.reset(), turnL: () => stage.turn(-1), turnR: () => stage.turn(1) })[b.dataset.v](); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('.menu').hidden) { menu(false); $('.t-theme').focus(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable],.menu')) return;
      if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') back(); else if (e.key === 'r' || e.key === 'R') replay();
      else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); setPlay(!playing); }
    });
    window.addEventListener('hashchange', route);

    const want = Q.get('mode') || store.get('mode') || cfg.mode || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(pick(Q.get('theme'), store.get('theme'), cfg.theme), want, false); route();
    return { setTheme, go: (id, step = 1) => { location.hash = `#/${id}/${step}`; }, setState: set, get state() { return { ...state }; }, get scene() { return scene; }, get theme() { return theme.id; }, next, back, play: () => setPlay(true), pause: () => setPlay(false), stage };
  };
})(window.Diorama);
