---
name: diorama-ui
description: Builds interactive "little world" interfaces - an isometric or toon-3D scene on a stage, with a step-by-step guide, live controls, animated flows and swappable themes (paper, winter fair, Diwali, underwater, or one made to order). Ships a tested, dependency-free starter engine, four themes, a prop library and checkers. Use this whenever someone wants an interactive explainer, a visual course or lesson, a "how X works" page, a clickable system or architecture walkthrough, a hands-on simulator or virtual lab, a themed or seasonal learning site, or mentions christmas-electronics, well-kept-secrets, Dilum Sanjaya, isometric diagrams, dioramas or toon 3D scenes, even if they only say "make this fun to explore" or "explain this visually with something I can play with". Also use it to add a theme, prop, lesson or 3D mode to an app already built this way. Not for landing pages, plain charts, static diagrams or slide decks.
---

# Diorama UI

Build a small working world that a reader can step through and poke. The method comes from two sites by Dilum Sanjaya, Christmas Electronics (toon 3D bench) and Well-Kept Secrets (isometric course). They look unrelated but are the same machine:

- **One stage** holds a miniature scene of solid objects, joined by links, with things visibly moving along them.
- **One panel** says one idea at a time, next to something to press.
- **Content is data.** A step is a change to the scene, and the engine animates the difference.
- **The theme reaches into the scene.** Snow settles on the battery itself. That is why it feels like a world and not a colour scheme.

The starter in `assets/starter/` implements this. You supply three independent things: **lessons**, **props** and a **theme**. Start from it instead of writing an engine, because the hard parts are already solved there: label collisions, camera fit, step diffing, keyboard, deep links, phones, reduced motion.

Do not copy artwork, text or code from the reference sites. Draw your own props and decor.

## Workflow

### 1. Find the world and the moment
Decide these before touching files. If the user left them open, choose and state your choice in a line.

- **The world:** which 4-8 physical things stand for the subject? Abstract ideas need a body: a queue becomes people at a stall, a cache becomes a shelf by the door.
- **The moment:** the one thing the reader does that makes the idea click, such as pulling the sun to zero and seeing the power flow reverse. Design the lesson backwards from it. Without one, this is a slideshow.
- **The truth:** what does the simulation simplify? Check facts and figures you state, and say on the page what is simplified.

### 2. Copy the starter
```bash
cp -R <skill>/assets/starter <project>/<app-name>
```
Open `index.html` directly; there is no build step. Replace `content/lessons.js` and set `id`, `brand` and `theme` in `index.html`. Add your own props to `content/props.js` (already loaded) and any page-specific CSS in a `content/app.css` you link yourself. Remove the script tags and files of themes you do not ship, and for the SVG version also `index-3d.html` and `engine/stage-three.js`. One lesson is fine: the lesson list, cards and overall progress hide themselves. In a React, Vue or Svelte project, mount it in one component's root element and keep the engine as it is. Edit `engine/` only to fix a bug or add a capability that data cannot express.

### 3. Write the lessons
Read `references/content.md` for the schema. In short:

```js
Diorama.lesson({
  id: 'solar-day', title: 'A House That Runs on Sunlight', icon: 'house',
  state: { sun: 80 },
  controls: [{ id: 'sun', type: 'slider', label: 'Sunlight', min: 0, max: 100, unit: '%' }],
  react: (s) => ({ flows: { power: { rate: s.sun / 60 } }, entities: { home: { lit: s.sun > 20 } } }),
  steps: [
    { short: 'Panel', title: 'Light lands on the panel', body: '…',
      scene: { entities: { panel: { prop: 'solar', at: [-5, 0], label: 'solar panel' } } } },
    { short: 'Home', title: 'Power reaches the house', body: '…',
      scene: { entities: { home: { prop: 'house', at: [3, 0], label: 'home' } },
               links: { wire: { from: 'panel', to: 'home', style: 'pipe' } },
               flows: { power: { route: ['wire'], kind: 'energy' } } } },
  ],
});
```

Keep each step to one change and under 60 words. Let the stage carry the explanation.

### 4. Draw the props the subject needs
The starter has 15 (house, solar, sun, cloud, battery, machine, server, pylon, person, tree, tower, button, lamp, stall, kettle). A lesson made only of these looks generic, so draw at least the two or three objects that *are* the subject. `references/props.md` has the kit and `references/style-guide.md` the rules that keep new objects looking like the old ones. Open `style-guide.html` in the app to see yours beside the rest. A prop is one function, works in 2D and 3D, and takes its colours from the theme.

### 5. Choose or make a theme
Use a shipped theme (`ledger`, `winterfair`, `diwali`, `tidepool`) or write one with `references/theming.md`. A theme is more than a palette: it sets type, depth, labels, layout, wording, scene materials, a topping that lands on objects, corner decor and drifting particles. Colour-only themes look like recolours.

### 6. Pick the renderer
SVG isometric is the default: no dependencies, crisp, light, works from a file. Choose Three.js only when turning the object matters or the user asks for 3D; it adds a dependency and a build step. Lessons, props and themes need no changes. See `references/three-renderer.md`.

### 7. Check, then look
```bash
node <skill>/scripts/validate.mjs <app>/index.html          # 1 second: references, contrast, NaN, extremes of every control
python3 <skill>/scripts/check.py <app>/index.html shots     # about 45 seconds: real browser, all steps, themes, 3 sizes, every control at its limits
```
Fix the cause of every failure. `style` lines from the validator are departures from the style guide: fix them, or know why this one is different. Then open the pictures. A clean run has never yet meant a finished page, so look at all of them:
- `shots/sheet-*.png`: every step, six to a picture. Ask of each: can I name every object without its label? Is the scene large and balanced? Does decor cover anything? Would this theme still be recognisable in greyscale?
- `shots/poked-*.png`: the stage after the reader has acted, with every control at both ends and simulations run to rest. Your moment is in here. Is it obvious without reading the numbers? Does every label still sit by its own object?
- `shots/phone-*.png`: at least one.

For a `tick` simulation or any figure in the text, also test the model in Node: one assertion per claim (`test/model.test.js`), so that a later change to the model cannot leave the words wrong.

### 8. Hand over
If the user will simply open or send the page, give them one file: `node <skill>/scripts/bundle.mjs <app>/index.html out.html`, and keep the folder as the editable source. Developers want the folder. The shipped themes load web fonts when online and fall back to system fonts offline; remove `href` from the theme if the page must make no requests.

If it will be hosted, the folder is already a static site: relative paths, `#/lesson/step` links, no build. Fill in the description and sharing tags in `index.html`, then run `python3 <skill>/scripts/share.py <app>/index.html --step <lesson>/<n>` for a share picture and tab icon drawn from the scene; it lists any tag still missing. Test it from a subfolder on a local server, because that is where wrong paths show. Deploying is the user's decision, so ask first.

### 9. Improve this skill
Every build is also a test of the skill. Keep a list while you work of whatever cost you a second attempt: a rule you had to guess, a fault the checkers passed, code you wrote that the next app will need too. Then, if this skill folder is the user's own editable copy:
1. Add an entry to `references/field-notes.md` in the format shown there.
2. Turn a fault that a script could have seen into a check, and plant the fault to prove the check fails. Prefer that to another paragraph of advice.
3. Something needed once stays in the notes; when a second build needs it, move it into the starter or the guides.
4. Re-run both checkers on the starter.

Leave names, clients and private details out of the notes. Do not commit or push unless asked. If the skill is an installed copy, give the user the list instead.

## What makes it good

- **Cause and effect on the stage.** Every control visibly changes the scene within a moment, not only a number. `check.py` fails a control that changes nothing.
- **Two ways to act.** Put the action on the object *and* in the panel: `act: { toggle: 'lamp' }` on the entity, a control with the same id beside the text.
- **Ask before showing.** A step that has the reader guess ("One server slows down. How many visitors notice?", with a `choice` control) and then runs it teaches more than one that announces the answer.
- **Colour means something.** One highlight for "current" and "go". Red, amber and green only for state; a thing that is merely off is grey.
- **Motion carries information.** Packets show direction and rate. Ambient particles are few, slow and behind everything.
- **Chrome stays quiet.** Panels are flat and calm so the scene is the most detailed thing on the page.
- **Plain words.** Name things as the reader would ("From the grid", not "Grid import"). Labels are one or two words.
- **It works without a mouse.** Anything clickable on the stage has a label, which the engine turns into a real button.

## Reference files
- `references/content.md` - lesson schema, state, `react`, `tick`, laying out a scene, story shapes. Read for every new app.
- `references/props.md` - drawing kit, axes, worked example, common mistakes. Read before drawing.
- `references/style-guide.md` - rules for objects, moving things and interface elements. Read before drawing props or adding CSS.
- `references/theming.md` - every token, toppings, decor slots, how to go from a mood to a theme. Read before making a theme.
- `references/three-renderer.md` - 3D setup, parity rules, performance.
- `references/field-notes.md` - what earlier builds taught, and what is still open. Skim before a new app; add to it after.
- `references/anatomy.md` - what the two reference sites do and why, with measurements. Read when matching their look closely or designing something the starter lacks.
