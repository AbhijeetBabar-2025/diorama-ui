/* Ledger: cream paper, monospaced type, ink outlines, one highlighter colour. Calm; good for long courses. */
Diorama.theme('ledger', {
  name: 'Ledger', layout: 'course', labels: 'below',
  fonts: { display: '"IBM Plex Mono", ui-monospace, Menlo, monospace', body: '"IBM Plex Mono", ui-monospace, Menlo, monospace', mono: '"IBM Plex Mono", ui-monospace, Menlo, monospace', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap' },
  shape: { radius: 12, button: 9, ink: 1.6, depth: 'drop' },
  modes: {
    light: { paper: '#f3ece0', card: '#faf5ec', ink: '#201d19', muted: '#6a6358', line: '#dcd2c1', primary: '#c5dfa3', onPrimary: '#1d2b12', accent: '#8f7fd6', good: '#4c9a4f', warn: '#dc9a2b', bad: '#d2503f', floor: '#f8f0e4', grid: '#e9ddcb', shade: 'rgb(80 60 35 / .45)', shadow: .22, focus: '#4b6f2a' },
    dark: { paper: '#11182a', card: '#18213a', ink: '#e2e8f5', muted: '#98a6c6', line: '#2a3757', primary: '#4d6231', onPrimary: '#f2f8e6', accent: '#8f7fd6', good: '#6fbb70', warn: '#e6b04f', bad: '#e8705f', floor: '#141d33', grid: '#202c49', drop: '#060a14', shade: 'rgb(0 0 0 / .8)', shadow: .6, focus: '#b9d891', scene: { ink: '#0b0f1c', stone: '#c9c4b8' } },
  },
  scene: { ink: '#201d19', primary: '#7fb35c', accent: '#8069c9', stone: '#ddd6c8', wall: '#efe5d2', roof: '#c8694a', wood: '#d3a873', metal: '#a9b0ba', machine: '#3a4256', screen: '#243149', glass: '#9cc7dd', light: '#ffd35c', leaf: '#6aa765', cloud: '#ffffff', skin: '#e9b48d', hair: '#3b2a22', wire: '#7fb35c', hot: '#dc7a3a', good: '#54b26a', bad: '#dc5546', neutral: '#d8d0c2' },
});
