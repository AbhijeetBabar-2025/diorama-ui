# Drawing props

A prop is `Diorama.prop('name', (k, s) => { … })`. `k` is the kit; `s` is the entity's data. Put new ones in `content/props.js`, loaded after `engine/props.js`.

## Axes
`x` down-right, `y` down-left, `z` up; `[0, 0, 0]` is the centre of the base. You see three faces: **top**, **right** (`'x'` axis, the plane `x = at`) and **left** (`'y'` axis, the plane `y = at`). Nothing on the other sides shows in 2D, so put the door, screen and handle on `'y'` or `'x'`.

Something that sticks out **sideways on screen** goes along `[+1, -1]` (right) or `[-1, +1]` (left). Along `[1, 1]` it points at the viewer and disappears behind the body. This is the most common mistake with spouts, handles and arms.

## Kit
| Call | Draws |
|---|---|
| `k.box({ x, y, z, w, d, h, c, cap })` | block; `w` along x, `d` along y |
| `k.cyl({ x, y, z, r, r2, h, c, cap, axis })` | cylinder; `r2` tapers it, near 0 is a cone; `axis: 'x'` or `'y'` lays it down, centred on its point (drum, wheel, barrel) |
| `k.ball({ x, y, z, r, c })` | sphere; `z` is its centre |
| `k.gable({ x, y, z, w, d, h, c, wall, cap })` | pitched roof, ridge along x |
| `k.tube([[x, y, z], …], { r, c })` | pipe, leg, handle, cable |
| `k.slab([4 corners], { c, thick, grid, line })` | tilted panel; back-left corner first, then clockwise from above |
| `k.face(axis, { at, u, v, w, h, c, plain })` | plate on a face: window, screen, door |
| `k.dot(axis, { at, u, v, r, c, plain })` | round detail: knob, light, wheel |
| `k.mark(axis, { at, pts: [[u, v], …], c, w })` | stroke on a face: vent, bolt, crack |
| `k.text(axis, { at, u, v, size, c, s })` | short lettering |
| `k.glow({ x, y, z, r, c })` | soft light |
| `k.anim(kind, (k) => { … }, { delay, speed })` | `bob shake swing blink pulse steam` around whatever is drawn inside |

`k.anim` with a name of your own adds the class `a-<name>`: write its keyframes in `content/app.css`. Pause and reduced motion stop it for you.

**When the kit is not enough** (a leaf, a blob): in 2D, `k.p(x, y, z)` gives the screen point and `k.o.push('<path …/>')` adds raw SVG. `k.p` also reserves room in the camera, which helps for parts that appear later, but tags then float at that height too. Such a prop will not draw in 3D.

On `'y'` faces `u` is x and `v` is z. On `'x'` faces `u` is y and `v` is z. On `'z'` (tops) `u, v` are x, y. `plain` drops the outline.

`cap: 1` lets the theme put its topping there. Set it on roofs and flat lids, not on small parts.

`c` is a scene colour name: `primary accent stone wall roof wood metal machine screen glass light leaf cloud skin hair wire hot good bad neutral ink`. Use names, not hex, or the prop will not follow the theme. Hex is for the rare fixed colour, such as a real wire code.

## Worked example
```js
Diorama.prop('fridge', (k, s) => {
  k.box({ w: 2.2, d: 2, h: 0.2, c: 'stone' });                                   // plinth: grounds it
  k.box({ z: 0.2, w: 1.8, d: 1.6, h: 3.2, c: s.c || 'accent', cap: 1 });         // body
  k.mark('y', { at: 0.8, pts: [[-0.88, 2.2], [0.88, 2.2]], c: 'ink', w: 2 });    // door split
  k.tube([[0.6, 0.9, 1.2], [0.6, 0.9, 1.9]], { r: 0.06, c: 'metal' });           // handle
  k.dot('y', { at: 0.8, u: -0.55, v: 2.9, r: 0.12, c: s.on ? 'good' : 'neutral' });  // off is not an error
  if (s.open) k.glow({ x: 0, y: 1, z: 1.4, r: 1.4 });
});
```

## Making it readable
1. **Silhouette first.** Get the outline right with 2-4 solids. If you cannot name it in one flat colour, detail will not save it.
2. **Exaggerate the telling part.** A kettle is its spout and handle; make them a third bigger than life.
3. **Then 3-6 details:** a plinth, a seam, a light, a vent. Stop there.
4. **Show state in form,** not only colour: a pressed button is lower, an open door is open, a full tank is full.
5. **Draw back to front.** There is no depth buffer inside a prop in 2D: smaller `x + y` and lower `z` first.
6. Keep sizes consistent: a person is about 2.4 tall, a machine 2, a house 3.2.

## Look at it
Open `style-guide.html` and switch themes. Your prop is in the first section, at the same scale as the others. List its states in `STATES` at the top of that page's script to see them side by side. The rules are in `style-guide.md`.

A theme can redraw a prop just for itself: `props: { tree: (k, s) => { … } }` in the theme object. Use it for one or two signature objects.
