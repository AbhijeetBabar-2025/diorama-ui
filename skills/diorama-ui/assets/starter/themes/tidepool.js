/* Tidepool: rounded, shallow-water colours, moss toppings, rising bubbles. Friendly; suits children and biology. */
(function () {
  const weed = (x, h, c, s) => `<path d="M${x} 200C${x - 16 * s} ${200 - h * 0.35} ${x + 18 * s} ${200 - h * 0.6} ${x} ${200 - h}C${x + 34 * s} ${200 - h * 0.6} ${x + 4 * s} ${200 - h * 0.35} ${x + 13} 200Z" fill="${c}" stroke="#1d4550" stroke-width="1.8"/>`;
  const fish = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})" stroke="#1d4550" stroke-width="1.8" stroke-linejoin="round"><path d="M-14 0-27-9V9Z" fill="${c}"/><ellipse rx="17" ry="10" fill="${c}"/><path d="M-2-9.5Q-7 0-2 9.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="9" cy="-2" r="1.8" fill="#1d4550"/></g>`;
  Diorama.theme('tidepool', {
    name: 'Tidepool', layout: 'course', labels: 'below',
    fonts: { display: '"Fredoka", "Arial Rounded MT Bold", system-ui, sans-serif', body: '"Nunito Sans", system-ui, sans-serif', mono: 'ui-monospace, Menlo, monospace', href: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito+Sans:wght@400;600;700&display=swap' },
    shape: { radius: 20, button: 14, ink: 1.8, depth: 'drop' },
    modes: {
      light: { paper: '#dff2f1', card: '#f6fdfb', ink: '#15363f', muted: '#4a6d74', line: '#b9dcd9', primary: '#ffb39c', onPrimary: '#47180b', accent: '#3f9fc4', good: '#2f9c7a', warn: '#e09a2d', bad: '#d9534a', floor: '#d3eeec', grid: '#b5deda', shade: 'rgb(20 80 90 / .4)', shadow: .2, focus: '#0f6d86', amb: '#ffffff' },
      dark: { paper: '#06222e', card: '#0c303e', ink: '#e2f6f4', muted: '#93bcc2', line: '#1b4b5a', primary: '#ff9a80', onPrimary: '#3a1207', accent: '#58b7d8', good: '#5cc7a3', warn: '#efb75a', bad: '#f4796d', floor: '#0a2b38', grid: '#154353', drop: '#021018', shade: 'rgb(0 0 0 / .8)', shadow: .55, focus: '#ffd0c2', amb: '#7fd6e6', scene: { ink: '#04161e' } },
    },
    scene: { ink: '#1d4550', primary: '#ff8b6e', accent: '#3f9fc4', stone: '#e6cfa6', wall: '#fbeeda', roof: '#2d8fa8', wood: '#d9a878', metal: '#9fb9c1', machine: '#2f6f88', screen: '#17414f', glass: '#b5e6ea', light: '#ffd76a', leaf: '#3fae8a', cloud: '#ffffff', skin: '#eab391', hair: '#5a3a2c', wire: '#3fae8a', hot: '#ff8b6e', good: '#45b98f', bad: '#e2604f', neutral: '#d8e6df', topping: '#7ccf9d' },
    topping: { c: 'topping', rise: 0.1, drip: 0.34 },
    ambient: { glyph: '<svg viewBox="-10 -10 20 20"><circle r="8.5" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.5"/><circle cx="-3" cy="-3.5" r="1.8" fill="currentColor"/></svg>', count: 16, dir: 'rise', size: 18, time: 20 },
    decor: {
    // where we are: light from the surface, far reefs. Large, pale, no outlines
    backdrop: '<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMin slice"><g fill="var(--accent)"><path opacity=".07" d="M120 0h90L90 330H-40zM380 0h60l-60 380H250zM640 0h110l60 340H680zM880 0h50l130 300H960z"/><path opacity=".07" d="M0 210c60-50 110-30 150-70s90-30 120 10 70 10 110 50 120 20 170-10 80-70 140-60 60 60 120 50 110-60 190-30V560H0z"/><path opacity=".07" d="M0 280c90-60 150 10 240-20s120-50 200 0 170 20 240-20 200-30 320 20V560H0z"/></g></svg>',
      band: `<svg viewBox="0 0 900 60" preserveAspectRatio="xMidYMid slice">${fish(330, 24, 0.8, '#ff8b6e')}${fish(390, 40, 0.55, '#ffd76a')}${fish(610, 26, -0.75, '#58b7d8')}</svg>`,
      stageLeft: `<svg viewBox="0 0 210 200" preserveAspectRatio="xMinYMax meet">${weed(18, 130, '#3fae8a', 1)}${weed(44, 92, '#2d8f74', -1)}${weed(72, 60, '#7ccf9d', 1)}<path d="M0 200V186Q50 172 100 188T190 200Z" fill="#e6cfa6" stroke="#1d4550" stroke-width="1.8"/></svg>`,
      stageRight: '',
    },
  });
})();
