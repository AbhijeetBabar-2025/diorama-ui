/* Diwali night: deep indigo and marigold, garlands, diyas and rising sparks. Dark by design, with a daylight mode. */
(function () {
  const flower = (x, y, r, c, d) => `<g transform="translate(${x} ${y})">${Array.from({ length: 9 }, (_, i) => `<circle cx="${(Math.cos(i * 0.698) * r * 0.62).toFixed(1)}" cy="${(Math.sin(i * 0.698) * r * 0.62).toFixed(1)}" r="${r * 0.42}" fill="${c}"/>`).join('')}<circle r="${r * 0.5}" fill="${d}"/></g>`;
  const garland = (x0, x1, y, sag, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return flower(x0 + (x1 - x0) * t, y + sag * 4 * t * (1 - t), 7.5, i % 2 ? '#f2a01e' : '#e8641b', i % 2 ? '#d97a10' : '#c24a10'); }).join('');
  const diya = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-22" r="30" fill="#ffb02e" opacity=".14"/><circle cy="-22" r="18" fill="#ffb02e" opacity=".22"/><path d="M0-40C9-28 9-18 0-13-9-18-9-28 0-40Z" fill="#ffc23d"/><path d="M0-30C4-24 4-18 0-15-4-18-4-24 0-30Z" fill="#fff3c4"/><path d="M-32-13Q0-3 32-13 27 14 0 14-27 14-32-13Z" fill="#b8502b" stroke="#4a1c12" stroke-width="2" stroke-linejoin="round"/><path d="M-22 1Q0 10 22 1" fill="none" stroke="#ffc23d" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/></g>`;
  const lantern = (x, y, c) => `<g transform="translate(${x} ${y})" stroke="#3a1530" stroke-width="1.5" stroke-linejoin="round"><path d="M0-40V-16"/><path d="M0-16 12-4 0 10-12-4Z" fill="${c}"/><path d="M0-16V10M-12-4H12" opacity=".6"/><path d="M-6 8-8 24M0 10V28M6 8 8 24" stroke="${c}" stroke-width="2.5"/></g>`;
  Diorama.theme('diwali', {
    name: 'Diwali night', layout: 'bench', labels: 'above',
    fonts: { display: '"Yatra One", "Kohinoor Devanagari", Georgia, serif', body: '"Mukta", "Kohinoor Devanagari", system-ui, sans-serif', mono: 'ui-monospace, Menlo, monospace', href: 'https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;700&family=Yatra+One&display=swap' },
    shape: { radius: 14, button: 20, ink: 1.8, depth: 'soft' },
    words: { play: 'Light it up' },
    modes: {
      dark: { paper: '#1d1238', card: '#291a4a', ink: '#fdf1dc', muted: '#c3b2dc', line: '#46307a', primary: '#f2a01e', onPrimary: '#2a1204', accent: '#e4467c', good: '#5cc08a', warn: '#f2a01e', bad: '#ff7a6b', floor: '#241643', grid: '#38245f', rail: '#7a1f4b', onRail: '#ffe9c4', title: '#ffc766', label: '#f2a01e', drop: '#0d0720', shade: 'rgb(0 0 0 / .8)', shadow: .6, amb: '#ffc23d', scene: { ink: '#150a2b' } },
      light: { paper: '#fff3de', card: '#fffaf0', ink: '#35143a', muted: '#7a5a72', line: '#f0d3a6', primary: '#b3245f', onPrimary: '#ffffff', accent: '#e8641b', good: '#2f8f5e', warn: '#dd8a12', bad: '#cf3a2e', floor: '#fff1d8', grid: '#f6dcb2', rail: '#8d1d4c', onRail: '#ffe9c4', title: '#8d1d4c', label: '#b3245f', shade: 'rgb(120 60 20 / .4)', shadow: .22, amb: '#f2a01e' },
    },
    scene: { ink: '#3a1530', primary: '#e4467c', accent: '#f2a01e', stone: '#c98f63', wall: '#fbe0b4', roof: '#b3245f', wood: '#cc8450', metal: '#c9a96a', machine: '#5a3a9a', screen: '#2b1a4d', glass: '#a7b9ef', light: '#ffc23d', leaf: '#3c9c6a', cloud: '#e9dcff', skin: '#c98a62', hair: '#2a1622', wire: '#f2a01e', hot: '#e8641b', good: '#4fbf84', bad: '#ef5a4c', neutral: '#d9b48c', topping: '#f2a01e' },
    topping: { style: 'beads', c: 'topping', c2: 'hot' },
    ambient: { glyph: '<svg viewBox="-10 -10 20 20"><circle r="9" fill="currentColor" opacity=".25"/><circle r="4" fill="currentColor"/></svg>', count: 22, dir: 'rise', size: 11, time: 18 },
    decor: {
      band: `<svg viewBox="0 0 900 84" preserveAspectRatio="xMidYMin slice">${garland(-20, 300, -4, 34, 22)}${garland(300, 620, -4, 34, 22)}${garland(620, 940, -4, 34, 22)}${lantern(300, 44, '#e4467c')}${lantern(620, 44, '#5cc08a')}</svg>`,
      rail: `<svg viewBox="0 0 58 260" preserveAspectRatio="xMidYMax slice">${diya(29, 238, 0.7)}${garland(-6, 64, 130, 22, 6)}</svg>`,
      stageLeft: `<svg viewBox="0 0 210 200" preserveAspectRatio="xMinYMax meet">${diya(46, 178, 1)}${diya(112, 186, 0.62)}${diya(154, 189, 0.44)}</svg>`,
      stageRight: '',
    },
  });
})();
