# Themes

A theme is one object, `Diorama.theme('id', { … })`, in its own file. Changing it never touches lessons. Copy the shipped theme closest in *structure* (paper course, festive bench, dark glow, rounded play) and replace everything.

## From a mood to a theme
1. **Name a place and time,** not an adjective. "Harbour office, 1950s, rain" gives you materials; "nautical and modern" gives you navy stripes.
2. **List five things found there.** They become: the topping, the corner object, the header strip, the particle, the paper.
3. **Pick the ink.** Outlines are the strongest colour on the stage. Tint them to the place (brown-black, pine, plum), never pure black.
4. **Paper, then one highlight.** The highlight marks "current" and "go". Everything else stays quiet.
5. **Pick type with the same history** as the place, for display and for body.
6. **Check in greyscale.** If it could be any other theme, the decor, type or shape is not doing its share.

## The object
```js
Diorama.theme('harbour', {
  name: 'Harbour office',
  layout: 'course',          // course: lesson list, head, goals · bench: colour spine, header strip, lesson cards
  labels: 'below',           // below: pills under objects · above: signs on a leader line
  fonts: { display, body, mono, href },   // href: optional web font stylesheet, the only network request; always end the stack with system fonts
  shape: { radius: 12, button: 9, ink: 1.6, depth: 'drop', caps: false },
  words: { play: 'Try it' }, // optional wording
  modes: { light: { …tokens }, dark: { …tokens, scene: { ink: '#0b0f1c' } } },   // one is enough; two gives a switch
  scene: { …materials },     // shared; a mode's own `scene` overrides parts of it
  topping: { c: 'topping', rise: 0.14, drip: 0.42 },
  ambient: { glyph: '<svg …>', count: 18, dir: 'fall', size: 14, time: 20 },
  decor: { backdrop, band, rail, stageLeft, stageRight },
  props: {},                 // redraw a prop for this theme only
});
```
`depth`: `drop` hard ink shadow, printed feel · `soft` blurred shadow, warm · `flat` · `glow` lit edges, for dark themes.

### Mode tokens (hex)
| Token | Used for | Needs |
|---|---|---|
| `paper`, `card`, `floor` | page, panels, stage | |
| `ink` | text | 7:1 on card and paper |
| `muted` | small text | 4.5:1 on card, paper and floor |
| `primary`, `onPrimary` | current item, main button | 4.5:1 with each other |
| `line`, `grid` | borders, stage grid | visible but quiet |
| `accent`, `good`, `warn`, `bad` | tags and state | tell apart without colour alone |
| `link`, `title`, `label`, `rail`, `onRail`, `focus`, `amb`, `drop` | optional: arrows and dashed links (default `ink`), headings, sign outlines, spine, focus ring, particles, hard shadow | set `focus` when `primary` is pale |
| `shade`, `shadow` | shadow colour `rgb(… / .4)`; ground shadow strength 0-1 | about .2 light, .6 dark |

You can add your own token (for example `sky`) and use `var(--sky)` in decor.

### Scene materials
All required: `ink primary accent stone wall roof wood metal machine screen glass light leaf cloud skin hair wire hot good bad neutral`, plus the topping's colour. `primary` and `accent` colour most objects, so make them strong and clearly different. Keep `stone` near the paper so plinths recede. In dark modes keep the objects as bright as by day and darken only the outline; lit objects on a dark floor are what looks good.

## Topping
What has settled on every flat lid and roof. This is the cheapest way to make the theme feel real.
- Default style drapes a sheet with drips: snow, moss, icing, sand, dust. `rise` is thickness, `drip` how far it hangs.
- `style: 'beads'` strings blossoms or lights along the edges, alternating `c` and `c2`.
- `style: 'flat'` is a thin straight-edged layer: dust, damp, moonlight on lids.
- Leave it out for a clean technical look, as `ledger` does.

## Decor
SVG strings with no scripts or outside images. They sit in five slots and never catch clicks.
| Slot | Place | Suggested viewBox |
|---|---|---|
| `band` | header strip, fades at both ends | `0 0 900 84`, `xMidYMax slice` |
| `rail` | foot of the spine, bench only | `0 0 58 260`, `xMidYMax slice` |
| `backdrop` | whole stage, behind the scene | `0 0 1000 560`, `xMidYMin slice` |
| `stageLeft`, `stageRight` | bottom corners of the stage | `0 0 210 200`, `xMinYMax meet` / `xMaxYMax meet` |

- Outline decor in the same ink and weight as the props, so it belongs to the same world.
- **When the theme is a place, use `backdrop`.** A flat floor with themed trimmings reads as decoration; a horizon reads as being there. Keep it to 2-4 large shapes in the upper third (hills, skyline, window), low contrast against `floor`, no outlines, so labels and links stay readable. Pair it with stage weather and commit to the light of the place: a monsoon is dark at noon, so its *light* mode should not be pale. A course-like, technical theme is better without one.
- One strong corner beats two weak ones. The legend moves aside for `stageLeft`; the view buttons sit at bottom right, so keep `stageRight` low or empty.
- Build repeats with small functions (`garland()`, `pine()` in the shipped themes). It is shorter and easier to adjust than pasted paths.
- Use `var(--…)` for anything large and pale, such as sky or ground, so dark mode does not glare.

`ambient.dir`: `fall`, `rise`, `drift` or `rain`. It normally shows between the panels; `where: 'stage'` puts it over the scene as weather. Stay under 24 particles and 16 seconds or slower, except rain: a thin streak (`<svg viewBox="0 0 4 30">` with one line), `count: 40, size: 5, time: 2`; there `size` is the width. They are hidden for readers who ask for reduced motion.

## Real cultures and seasons
Use the objects people actually use, in the way they are used, and get names and spelling right. If you are unsure of a symbol's meaning, leave it out. Do not turn a sacred image into a particle or a button.
