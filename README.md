# diorama-ui

A [Claude Code](https://claude.com/claude-code) skill for building interactive "little world" interfaces: a scene on a stage that readers step through and play with, under a theme that reaches into the objects themselves.

![The same lesson in four themes](docs/themes.png)

## Install

```
/plugin marketplace add AbhijeetBabar-2025/diorama-ui
/plugin install diorama-ui@diorama-ui
```

Then ask for what you want:

> Make an interactive explainer of how DNS works, with a night-train theme.

## What you get

- **A starter app** with no dependencies and no build step. Open `skills/diorama-ui/assets/starter/index.html`.
- **Four themes**, light and dark: Ledger, Winter fair, Diwali night, Tidepool. A guide explains how to make your own.
- **A style guide you can look at:** `style-guide.html` shows every object, control and colour in any theme.
- **Two renderers, same content:** SVG isometric by default, or Three.js toon 3D (needs `npm install three@0.180` and a local server).
- **Checkers:** `validate.mjs` (Node) for broken references, contrast and style rules; `check.py` (Python with Playwright) for layout, phones, keyboard and reduced motion in a real browser; `bundle.mjs` to pack an app into one HTML file.

Lessons, objects, theme and layout are separate, so changing one does not touch the others.

## Good to know

- Checked in Chromium only.
- The shipped themes load Google Fonts when online and fall back to system fonts.

## Credit

The approach was learned from two sites by Dilum Sanjaya, [Christmas Electronics](https://christmas-electronics.vercel.app/) and [Well-Kept Secrets](https://well-kept-secrets.vercel.app/). This project is not affiliated with them and contains none of their code or artwork.

## Licence

Apache-2.0
