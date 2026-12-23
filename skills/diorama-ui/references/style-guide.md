# Style guide

What makes forty separate drawings and controls look like one world. Open `style-guide.html` in the starter to see every object, control and colour in any theme; your own props and themes appear there by themselves. `validate.mjs` prints a `style` line for each rule marked ✓.

## Objects
1. **Same footing.** ✓ Everything that stands on the floor stands on a base: a `stone` box or cylinder, `0.2` high, about `0.2`-`0.3` wider than the body on each side. Things in the air (sun, cloud) have none.
2. **Same scale.** Person 2.4 tall, machine 2, battery 2.5, house 3.2, pylon 4.6. A new object is sized against the person.
3. **Same pen.** Outlines come from the theme. For marks on a face use three weights only: `1.2` hairline (window bars), `2` detail (vents, seams), `3` emblem (a bolt).
4. **Same paint.** ✓ Scene colour names, never hex. One main colour (`primary` or `accent`), one or two materials, `ink` for gaps. If two neighbours share a main colour, pass `c` to one of them.
5. **Colour tells the truth.** ✓ `good` and `bad` appear only when the state says so. Off is `neutral`. Heat is `hot`, and a theme must give it a different colour from `bad`. At rest nothing shows `bad`.
6. **State changes shape or light, not only colour.** Pressed is lower, full is fuller, lit glows.
7. **Few parts.** ✓ Warns over 60; aim for under 40. A base, a body, one telling feature, three to six details.
8. **One lid.** `cap: 1` on the top surface that would catch snow, and nowhere else.
9. **Details face the reader:** on `'y'` first (controls, screens, doors), `'x'` second (vents, emblems).

## Things that move
Drawn about 16 wide around 0,0 with a 1.3 outline in `var(--s-ink)`, filled with one scene colour. ✓ No fixed colours. Recognisable at the size of a fingernail.

## Interface
| | Scale | Rule |
|---|---|---|
| Text ✓ | `--t-xs` 11, `--t-s` 12, `--t-m` 13, `--t-l` 14, `--t-xl` 16, `--t-2xl` 20, `--t-3xl` 28 | Titles use the display font at 800. Everything else uses the body font at 400, 600 or 700. Numbers use the mono font |
| Spacing ✓ | 2 4 6 8 12 16 20 24 32 | Inside a control 6-12, between panels 12, inside a panel 12-16 |
| Corners ✓ | `--r-s`, `--r-m`, `--radius`, `--btn-r`, `--r-full` | Small marks, boxes in a panel, panels, buttons, pills. All but the last grow with the theme's `shape` |
| Colour ✓ | theme variables | No fixed colours in CSS |
| Targets | 36 high, 44 on phones | Controls, not labels |

- **One main button** in view at a time (`btn--main`): the next step.
- **Depth means "press me".** Buttons and the current item have it; panels nearly none; readouts none.
- **The dashed box is for doing.** Controls go in it and nothing else does.
- **Labels** name objects, one or two words, lower case (the theme may set capitals). **Tags** give a condition. **Readouts** give a number.
- **Icons** are 24-unit line drawings, 1.9 stroke, round ends, always with a text name for screen readers.

## Adding something new
Draw it, open `style-guide.html`, and look at it beside its neighbours in the lightest and the darkest theme. It belongs if you cannot tell which one was added last.
