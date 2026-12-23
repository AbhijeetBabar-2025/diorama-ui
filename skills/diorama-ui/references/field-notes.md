# Field notes

What each build taught this skill, newest first. Keep an entry under 40 lines. **Fixed** means the starter, a guide or a checker changed; **Open** means seen once, so waiting for a second case.

Format: the app in one line, the steps taken, then `what happened -> what changed` for each fault, and what is still open.

## 2026-12-23 - Loose Change (6 money lessons for young adults, 21 steps, hosted folder)

**Steps taken**
1. Chose the world (a corner shop at 11pm), one moment per lesson, and what each model leaves out.
2. Copied the starter; removed the shipped themes and 3D files.
3. Wrote `content/model.js` first and ran it in Node. Running it across the slider range showed that an early start wins at 7% growth but loses at 5%, which became that lesson's last step.
4. Drew 13 props, one theme, six lessons. Both checkers passed on the first run.
5. Looked at the pictures and found eight faults. Fixed, scripted the interactive states, found four more.
6. Added number tests, share picture, icon and README; tested from a subfolder on a server.

**Fixed**
- A clean `check.py` run hid 12 visible faults -> it now makes contact sheets, so that all steps get looked at.
- Faults that exist only after the reader acts were invisible -> `check.py` now sets every control to its limits, runs simulations to rest, checks the layout again and saves `poked-*.png`.
- A tag on a front object landed on the one behind and named the wrong thing -> new warning, and advice to put values in the label. The first version of this check missed a planted fault; it was corrected only because the fault was planted.
- The "not financial advice" line was below the fold on three last steps -> mount option `note`, and a warning when a callout is cut off.
- Changing a slider mid-run mixed two plans -> the restart pattern in `content.md`.
- Nothing helped with hosting -> `share.py` and the hosting part of step 8.
- The starter's own two lessons broke the new rules (labels on the lamp and second kettle, two cut-off callouts) -> corrected.

**Open**
- Currency and number formats per reader: solved in the app with a small `content/currency.js`. Move it into the starter if a second app needs it.
- `style-guide.html` lists themes and prop states by hand, so each app has to edit it.
- The validator does not notice a link that is `bad` red while nothing is wrong.
- A prop can pass every check and still read as something else (a basket of goods looked like a city until it got a rim and a handle). Only looking finds this.
