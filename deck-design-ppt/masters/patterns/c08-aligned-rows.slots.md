# C08 Aligned rows: Slot Budgets

One row per item, with numbers, bars and judgment on the same line. Use it when the reader has to
compare the same items on several measures: gaps to peers, results by region, levers by size.
Choose `p14` for one measure, and `c03` for ratings without numbers.

A full page for a working deck. The side column is required: it says what the rows mean.

## Title zone
- **Title**: ≤ 95 chars with the topic in it; 2 lines max. The Bain frame holds 145
- **Topic**: 1–3 words. BCG and Bain set it before the title. McKinsey leaves it out
- **Subtitle**: ≤ 100 chars, optional. It takes room from the rows
- **Section**: `{ name ≤ 24 chars, number, of, detail? }`. **Status**: "Preliminary", "Draft"

## Rows and columns
- **Rows**: 3–10; label ≤ 24 chars. Sort them by the measure that matters, largest first
- **Highlight**: the one or two rows the title is about. Neighbors share one mark
- **Columns**: 2–6; heading ≤ 24 chars with the unit in it. One column can hold bars
- **Bars**: 1–2 series, name ≤ 16 chars. Mark the one that carries the claim with `focus: true`
- **Target**: a dashed line across the bars; label ≤ 14 chars
- **Pills**: one column at most, for the number the title relies on
- **Text**: ≤ 45 chars a cell with six rows, or 30 Chinese characters
- **Total**: ≤ 20 chars. The page adds the rows up. A rate needs its own `total` value, or `total: null`. With a missing value the sum prints as "n/a"
- **Reading**: ≤ 200 chars under the table. State a pattern across rows, never one row's number again

## Side column
- **Title**: ≤ 34 chars. In the BCG frame it continues the page title, so end the title with "…"
- **Bridge** (optional): heading ≤ 32 chars with its unit; 2–6 steps, label ≤ 14 chars, for one column broken down
- **Points**: 3 with a bridge, text ≤ 95 chars; 4 without, text ≤ 125 chars. Heading ≤ 36 chars
- **Conclusion** (optional): a full sentence, ≤ 120 chars, with 3 points and no bridge

## Notes and source
- One line each, ≤ 150 chars

Leave no value out without saying so: `null` prints as "n/a". Pass unrounded numbers.
The page stops with a message when something does not fit, so shorten the text it names.

**Data schema:** see the header of `c08-aligned-rows.js`. Frame and side column: `../frames.js`.
