# What the two reference sites do

Studied live in December 2026. Both are by Dilum Sanjaya: christmas-electronics.vercel.app and well-kept-secrets.vercel.app. This records technique, not assets. Do not reuse their drawings, text or code.

| | Christmas Electronics | Well-Kept Secrets |
|---|---|---|
| Purpose | hands-on bench, 8 projects | course, 80 lessons of about 10 steps |
| Stage | Three.js, toon look, turn and zoom | SVG isometric, no 3D library |
| Outline | found from depth and normals after rendering; softens to blue-grey next to snow | drawn strokes |
| Navigation | red spine, lesson cards with thumbnails, tabs per lesson (Overview, Wiring, Code, Pinout, Diagrams) | lesson tree, numbered timeline, Back / "Next: Locks" |
| Play | press the real button on the bench or its twin in the panel; slow motion | replay, pause, step; the scene itself is the demo |
| Type | Merriweather, Sofia Sans and its semi-condensed cut, JetBrains Mono for code | JetBrains Mono for everything |
| Depth | soft warm shadows, thin tan borders | hard 2-3px ink drop shadow, `0` blur |
| Paper / ink | `#fdf3e6` / `#252321` | `#f4ebe0` / `#1d1b18` |
| Highlight | red `#cd473f` for current, green `#04824b` for go | pale green `#cfe3b2` for both |
| Dark mode | none; it commits to one world | yes, set before first paint; objects stay bright, floor goes navy |
| Labels | signs above, joined by a thin leader line | pills below, with a small icon |

## Shared decisions worth keeping
- **The stage gets about 60-65% of the width,** the panel about 20-25%. The page never scrolls on a desktop; the panel does.
- **Off-white paper and off-black ink.** No pure white or black anywhere.
- **Every object stands on a base** with a contact shadow, on a faint grid that fades at the edges.
- **Objects wear the theme.** The power supply has snow and a bow. A generic box in a festive page would break the spell.
- **Steps are scene snapshots.** On the course site each step lists entities, links, flows and metrics. Repeated casts are built by small functions, and only what differs animates. Numbers carry over from step to step until changed.
- **Say what changed.** "+ Eve, copying at the carrier" under the text tells readers where to look.
- **A cast that recurs.** The same few characters and buildings in the same places across lessons let readers skip re-learning the scene.
- **The next button names the next idea,** "Next: Locks".
- **Readouts change level,** with a coloured edge as well as the number, so state is not carried by colour alone.
- **Links to every step,** arrow keys, R and Space, and remembered progress.
- **A loader that says what is being built** ("Building the coin-op carousel"). It earns its place only for heavy 3D.
- **Many languages, right-to-left included.** Text lives in data and layout uses logical directions.

## Where this starter differs
- Themes are data, chosen at run time. Each reference site is one fixed world, plus dark mode on one of them.
- One prop function serves both renderers; the reference sites each have their own.
- Steps are patches, not full snapshots, so lessons are shorter to write.
- Not included: narration, translations, right-to-left layout, a course search. Add them in the app if asked for.
