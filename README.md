# diorama-ui

**Turn "explain how this works" into a small world people can play with.**

A skill for [Claude Code](https://claude.com/claude-code). You name a topic, and it builds a web page with a little scene, a short guide beside it, and something to press.

![Dropping a phone three times: savings pay for two repairs, the third becomes card debt](docs/money.gif)

*Why keep an emergency fund? Drop the phone and see. The savings jar pays for two repairs. The third one becomes debt.*

## How it works

1. **You ask**, in your own words: *"Make an interactive explainer about emergency funds, for young adults."*
2. **Claude picks real objects for the idea.** Savings become a jar, debt becomes a pile of bricks.
3. **It tells the story in short steps.** Each step changes one thing in the scene.
4. **It gives the reader a control.** They press, drag or guess, and the scene answers.
5. **It dresses the scene in a theme**, such as a corner shop at night or a rainy coffee estate.
6. **It checks its own work** in a real browser, on computer and phone sizes, and looks at the pictures before handing over.

You get ordinary web files. Open them on your computer or put them on any web host. There is nothing to install or build.

## Made with it

**How coffee grows.** Drag through the months: the rain stops and the berry ripens.

![Dragging a month slider while a coffee berry turns from green to orange, then picking begins](docs/coffee.gif)

**Why one slow server can take down a whole site.** Watch the lights fill up until visitors are turned away.

![One slow server fills every connection until visitors see an error](docs/server.gif)

**One lesson, four looks.** The theme changes the objects too: snow settles on the roofs, and marigolds hang from them at Diwali.

![The same solar power lesson in four themes](docs/themes.png)

These are recordings. The skill comes with the solar power lesson in the last picture, and a second one about a chai stall queue, ready to open and change.

## Install

In Claude Code:

```
/plugin marketplace add AbhijeetBabar-2025/diorama-ui
/plugin install diorama-ui@diorama-ui
```

Then ask for something:

> Make an interactive explainer of how DNS works, with a night-train theme.

## For developers

- **Starter app:** no dependencies, no build step. Open `skills/diorama-ui/assets/starter/index.html`.
- **Separate parts:** lessons, objects, theme and layout are plain data in their own files, so changing one does not touch the others.
- **Themes:** Ledger, Winter fair, Diwali night and Tidepool, each light and dark, plus a guide to making your own. `style-guide.html` shows every object, control and colour.
- **Two renderers, same content:** SVG isometric by default, or Three.js toon 3D (needs `npm install three@0.180` and a local server).
- **Scripts:**
  - `validate.mjs` (Node) finds broken references, poor contrast and style slips.
  - `check.py` (Python with Playwright) tests every step, theme, screen size and control in a real browser.
  - `bundle.mjs` packs an app into one HTML file.
  - `share.py` makes the share picture and tab icon for hosting.
- **Field notes:** `references/field-notes.md` records what each build taught the skill.

## Good to know

- Checked in Chromium only.
- The shipped themes load Google Fonts when online and fall back to system fonts.

## Credit

The approach was learned from two sites by Dilum Sanjaya, [Christmas Electronics](https://christmas-electronics.vercel.app/) and [Well-Kept Secrets](https://well-kept-secrets.vercel.app/). This project is not affiliated with them and contains none of their code or artwork.

## Licence

Apache-2.0
