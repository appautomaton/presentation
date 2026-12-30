# C07 Exhibit with breakout: Slot Budgets

One dense page: a trend, the part that explains it, and what to do about it. Use it when the
argument is "this grew, this segment is why, and it sits here". Choose `c01` for one chart with
drivers, and `c02` for a bridge between two totals.

## Title zone
- **Title**: ≤ 110 chars; 2 lines max. State the change and its cause in one sentence
- **Subtitle**: ≤ 95 chars; one supporting fact, never a repeat of the title
- **Tag**: ≤ 30 chars, top right (chapter or topic)

## Trend (left)
- **Periods**: 4–7. Growth is per year when every label is a year (2024, FY24, 2025E), and per period otherwise
- **Series**: 2–3. Mark exactly one with `focus: true`: the breakout explains that one
- **Series name**: ≤ 26 chars
- **Rows under the chart**: 0–2. `pill: true` for the row the title relies on; value ≤ 5 chars
- **Note**: ≤ 95 chars

## Breakout (middle)
- **Columns**: 2–4; label ≤ 10 chars
- **Series**: 2–3; name ≤ 16 chars. The first one is the main finding. A segment too thin for its number shows none
- All values must add up to the last value of the focus series, within rounding. The builder stops if they do not
- **Note**: ≤ 70 chars

## Side panel (right)
- **Table** (recommended): 4–5 columns, 3–5 rows; first column ≤ 15 chars. The last column is set large, so put the share or the answer there
- **Points**: 2–3 with a table, 4 without. Heading ≤ 38 chars, text ≤ 155 chars. End with the decision or the implication

## Notes and source
- **Notes**: 0–3, numbered automatically. End a heading with `^1` to point at the first one
- **Source**: ≤ 140 chars

Pass unrounded values. The chart rounds for display and calculates totals and growth itself.

**Data schema:** see the header of `c07-exhibit-breakout.js`.
