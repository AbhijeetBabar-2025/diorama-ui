# Lessons as data

Contents: [Lesson](#lesson) · [Step](#step) · [Entities, links, flows](#entities-links-flows) · [State and reaction](#state-and-reaction) · [Laying out a scene](#laying-out-a-scene) · [Story shapes](#story-shapes) · [mount options](#mount-options)

## Lesson
| Key | What it is |
|---|---|
| `id` | lowercase-with-hyphens; used in the link `#/id/step` |
| `title`, `short`, `summary` | `short` is for the lesson card |
| `group`, `minutes`, `level` | optional; `group` makes headings in the lesson list |
| `icon`, `iconSpec` | a prop name, drawn as the card's thumbnail |
| `steps` | the story, below |
| `state`, `controls`, `react`, `tick`, `play` | interaction, below |
| `metrics` | `[{ id, label }]`; values come from steps or `react`. Two to four at most |
| `legend` | `[{ kind, text }]`; `kind` is a packet name |
| `goals` | `[{ text, step }]`; ticked when the reader reaches that step |
| `tabs` | extra panels: `{ title, heading?, intro?, table: { head, rows } \| code \| html }` |

Text fields accept HTML and are inserted as written. Pass anything that came from a user or an API through `Diorama.esc()` first.

## Step
```js
{ short: 'Battery', title: 'Spare power is saved', tag: 'Key idea', tone: 'good',   // tone: good | warn | bad
  body: ['One paragraph.', 'Maybe a second.'],
  callout: { kind: 'tip', text: '…' },     // tip | warn | fact, optional title
  scene: { entities, links, flows },       // a PATCH on the step before
  metrics: { battery: '45%' },
  set: { sun: 100 },                       // state applied when the reader arrives here
  changes: ['+ battery'] }                 // optional; worked out from the scene if left out
```
`scene` patches merge by id: a new id adds, an existing id updates only the keys given, `null` removes. `changes: []` hides the "What changed" list, which is just noise when a step swaps the whole scene. Links lose themselves when an end is removed, and flows when a link is. The scene for step 4 is always the sum of steps 1-4, so back, forward and deep links all agree.

## Entities, links, flows
**Entity:** `{ prop, at: [x, y, z?], label, tags, tone, dim, act, …anything the prop reads }`. Changing `at` moves it smoothly.
- `tags: [{ text, tone }]` are short notes floating above it. For an object with another one behind it, the tag lands on that other object and names the wrong thing. Use tags on the back row only; elsewhere put the value in the label, which stays underneath (`label: 'card debt: $600'`).
- `act` makes it clickable: `{ toggle: 'key' }`, `{ hold: 'key' }` (true while pressed) or `{ tap: 'key' }` (counts up). The key is in `state`. Give it a `label`, which becomes the keyboard button.

**Link:** `{ from, to, style, bend, via, label, tone, color, cut, heads }`. `style`: arrow (default), `dashed`, or `pipe` (a solid tube: wires, water, roads). `bend: 'x'` or `'y'` goes along that axis first, then turns; `via: [[x, y]]` sets exact corners. `cut: true` breaks it with a cross. `heads`: `none` or `both`. `color` is a scene colour name.

**Flow:** `{ route: ['linkA', '-linkB'], kind, rate, bounce, speed }`. `-` runs a link backwards. `rate` is packets a second; 0 stops it. `bounce` returns the way it came (request and reply). On links shorter than about 2 tiles lower `speed`, or packets cross too fast to see. `kind`: message, sealed, energy, coin, ping, parcel, cup, or any prop name (half size). Add one with `Diorama.packet('drop', '<svg shapes around 0,0, about 16 wide>')`.

## State and reaction
`controls` write to `state`; `react` turns state into a scene patch; `tick` changes state over time.

| Control `type` | Fields |
|---|---|
| `slider` | `min max step unit` or `format(v)` |
| `toggle`, `hold` | `label`, `labelOn` |
| `choice` | `options: [{ v, label }]` |
| `button` | `set: {…}` or `set(state) => ({…})` |

Show at most three in one step, or the last falls below the fold (`check.py` warns). All take `id`, `label`, `main: true` (highlighted) and `steps: [2, 3]` (show only there, counted from 1).

`react(state, step, scene)` returns `{ entities, links, flows, metrics }`. It can only adjust things the steps have already introduced, so you can describe the whole system once and let it reveal. `step` counts from 0 in both functions. Metric values are plain or `{ v, level: 'good' | 'warn' | 'bad' }`.

`tick(state, dt, step)` returns changed state while playing. The stage redraws a prop only when its data changes, so round what props read (`level: Math.round(l * 20) / 20`); otherwise the prop is rebuilt sixty times a second.

Readers who ask for reduced motion see no packets or gliding, but `tick` still runs, so controls work for everyone. The Pause button does stop `tick`.

For a real simulation (queues, timeouts, chemistry) put the model in its own file, `content/model.js`, with no page code in it. Then you can run it in Node to check your claims. Show smoothed readings, averaged over a second or two; raw ones flicker.

**A control that changes the plan should restart the run**, or the result mixes two plans. Remember the plan in state and start again when it differs:
```js
tick(s, dt) { const plan = `${s.pay}/${s.rate}`; if (plan !== s.plan) return { plan, t: 0 }; … }
```

**Choices that carry across steps:** state lasts for the whole lesson, but a step's `set` overwrites it on arrival, and a link to step 6 replays every `set` before it. So use `set` only where a step needs a known start, and make the untouched value a sensible default.

Put the model's arithmetic in one place in `react` and derive everything from it. Numbers shown, flow rates and lamp states then cannot disagree.

## Laying out a scene
- `+x` runs down-right, `+y` down-left, `z` up. One unit is about 20px before zoom. `[0, 0]` is the middle.
- Centre to centre, leave about 5-6 units between ordinary props (they are 2-3 wide) and 7 around a house. The validator warns when they overlap.
- Screens are wide. A line along `x` alone becomes a steep diagonal that wastes both sides. Spread along **both** `+x -y` (to the right) and `-x +y` (to the left): `[-5, 5]`, `[0, 0]`, `[5, -5]` sit side by side on screen.
- Objects placed straight across like that can only be joined by a diagonal, which looks accidental. Links should follow the axes, so use one of these shapes:
  - **Hub:** main thing at `[0, 0]`, others at `[-6, 0]`, `[6, 0]`, `[0, -6]`, `[0, 6]`. Reads fastest.
  - **V, for a process:** `[-7, 1]`, `[1, 1]`, `[1, -7]` run left to right along the axes; `[7, 1]` is free in front and `[-5, -5]` behind.
  - **Fan out and back in** (one, three, one): source `[-7, 0]`, the three in a row across the flow at `[0, -5]`, `[0, 0]`, `[0, 5]`, target `[7, 0]`. Give the outer links `bend: 'y'` on the way out and `bend: 'x'` on the way back.
- Tall props hide what is behind them (smaller `x + y`), so put tall ones at the back.
- Labels of metrics: up to about 11 characters when there are three, or they wrap on phones.
- The camera frames every step at once, so nothing jumps. One far-off object shrinks everything.

## Story shapes
- **Build it up:** one part per step, and the last step hands over the controls. Best default.
- **Follow one thing** through a process: swap the scene each step (`null` for the old, new objects in the same places). Objects stay large and the reader's eye stays put.
- **Break it:** working system, remove or attack one part (`cut`, `tone: 'bad'`), then the fix.
- **Bench:** a single step with everything on it and strong controls. The timeline hides itself.
- **Compare:** a `choice` control swaps designs under the same load.

Useful `tag` values: Setup, Problem, Key idea, Fix, Your turn. End on *Your turn*.

## Mount options
`Diorama.mount(el, { id, brand: { name, tagline, mark }, lessons, themes, theme, mode, layout, renderer, words, note })`
- `note` is one short line that stays in view on every step ("General education, not financial advice"). A callout can be scrolled out of sight, so do not rely on one for this.
- `mode: 'dark'` sets the opening mode for readers who have not chosen; use it when the theme is a dark place.
- `id` separates saved progress between apps. `mark` is a prop name or an SVG string; `markSpec` passes data to the prop.
- `themes: ['diwali']` limits the menu; with one theme the menu hides.
- `words` replaces interface text, for another tone or language: `lessons lesson step of next back nextLesson finish goals timeline changed play guide progress replay pause resume theme min steps`.
- It returns `{ setTheme, go, setState, state, scene, next, back, play, pause, stage }`. Keep `window.app = …`, because `check.py` uses it.
- `?theme=`, `?mode=dark` and `?layout=bench` override for one visit.
