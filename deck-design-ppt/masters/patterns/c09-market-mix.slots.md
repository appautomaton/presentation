# C09 Market mix: Slot Budgets

Column width is how large a segment is, column height is what it consists of. Use it when the
argument needs both: "these two segments hold most of the market, and we are weak in them".
Choose `p13` when the columns are periods, or when size does not matter.

A full page for a working deck. The side column is required: it says what the mix means.

## Title zone
- **Title**: ≤ 95 chars with the topic in it; 2 lines max. The Bain frame holds 145
- **Topic**: 1–3 words. BCG and Bain set it before the title. McKinsey leaves it out
- **Subtitle**: ≤ 100 chars, optional
- **Section**: `{ name ≤ 24 chars, number, of, detail? }`. **Status**: "Preliminary", "Draft"

## Mix
- **Heading**: ≤ 42 chars; unit ≤ 24 chars, with the year
- **Segments**: 2–7, largest first; name ≤ 14 chars. Group everything below 3% of the total
- **Series**: 2–5, name ≤ 22 chars. The first one lies at the bottom and carries the claim
- **Values**: amounts, never percentages. Widths, shares and the total are calculated
- **Highlight**: neighbors only, so put them next to each other
- **Claim**: ≤ 28 chars. It follows a calculated share: "69% **of world coal power**"
- **Size**: the unit prints once, beside the total. A currency sign goes in `prefix`. Pick a `scale` that leaves ≤ 5 digits

## Second measure (optional)
- **Heading**: ≤ 25 chars; unit ≤ 24 chars
- **Columns**: 2–7, in the same order as the segments; name ≤ 10 chars, value ≤ 5 digits
- **Average**: label ≤ 7 chars. **Note** under a column: ≤ 6 chars, explained once in `noteLabel`
- Leave it out when the mix alone proves the title. The mix then takes the full width

## Side column
- **Title**: ≤ 34 chars. In the BCG frame it continues the page title, so end the title with "…"
- **Points**: 3, text ≤ 125 chars; or 4, text ≤ 90 chars. Heading ≤ 36 chars
- **Conclusion** (optional): a full sentence, ≤ 120 chars
- **Bridge** (optional): in place of the conclusion. heading ≤ 32 chars with its unit; 2–6 steps, label ≤ 14 chars

## Notes and source
- One line each, ≤ 150 chars. Say that the width shows size: many readers do not know the chart

PowerPoint has no such chart type, so the mix is drawn from shapes: change the data and rebuild.
The second measure is a native chart. The page stops with a message when something does not fit.

**Data schema:** see the header of `c09-market-mix.js`. Frame and side column: `../frames.js`.
