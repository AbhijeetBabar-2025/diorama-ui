# The 3D renderer

`engine/stage-three.js` draws the same lessons, props and themes in Three.js: toon shading in three bands, ink outlines, soft shadows, a camera you can turn. `index-3d.html` is a working page.

## Setup
It is an ES module, so it needs a server; opening the file directly will not work.
```bash
npm install three@0.180
npx vite            # or any static server
```
Load `core.js`, `props.js`, themes, content, `stage.js` and `app.js` as normal scripts, then:
```html
<script type="module">
  import './engine/stage-three.js';
  window.app = Diorama.mount(el, { …, renderer: 'three' });
</script>
```
With Vite or another bundler, delete the import map; `import * as THREE from 'three'` resolves by itself. Adding Three.js is a new runtime dependency, so say so to the user. `bundle.mjs` handles only the SVG version.

## How it looks the way it does
- **Outlines:** each mesh has a copy pushed outwards along its normals and drawn from the inside. Christmas Electronics instead finds edges in the depth image after rendering and turns the ink blue-grey next to snow. That is finer, but costs an extra full-screen pass.
- **Light:** one warm sun that casts shadows and one sky light. Raising either washes out the theme's colours.
- **Camera:** a long lens (24°), so it still reads as a diorama. Wide lenses make it look like a game.
- Labels stay in HTML, placed from the model's position each time the view changes.

## Keeping both renderers equal
Props draw only through the kit, so a new kit method must be added to both `SvgKit` (core.js) and `ThreeKit`, with the same arguments. `check.py` works on a served 3D page: `check.py http://localhost:5173/index-3d.html`.

Details on the back of a prop are now visible when the reader turns it. Finish the sides you skipped if turning matters.

## Performance
Each prop is 10-40 meshes. Up to about 30 entities is comfortable. The usual cause of stutter is a prop rebuilt every frame because `react` returned an unrounded number. For crowds, draw one prop holding many figures instead of many entities.
