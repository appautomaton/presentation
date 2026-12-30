# P13 Stacked Bar: Slot Budgets

## Title zone
- **Section tag**: ≤ 40 chars (e.g., "EXHIBIT 5 | ATTRITION ANALYSIS")
- **Action title**: ≤ 90 chars; 2 lines max
- **Subtitle**: ≤ 80 chars; 1 line

## Bar data
- **Bars**: 3–10 bars (one per time period or category)
- **Bar label**: ≤ 12 chars up to six bars, ≤ 6 chars above that ("Q1 26", not "FY 2026 Q1")
- **Segments**: 2–4 different names across the whole chart; the builder stops above 5. Each name once per bar. Put the segment the title is about first: it sits on the baseline in the strongest color
- **Segment name**: ≤ 16 chars; it sits beside the last bar
- **Segment value**: a number of zero or more. The total is calculated, so pass full precision and set `decimals` for display. A segment too thin for its number shows none

## Annotations (sidebar, optional)
- 1–3 annotation blocks
- **Heading** (optional): ≤ 30 chars. **Text**: ≤ 120 chars per block

## Source
- **Source line**: ≤ 80 chars

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  bars: [{ label, segments: [{ name, value, color? }] }],
  legend?: [{ name, color }],       // overrides segment colors
  decimals?,       // for display, 0 to 3; taken from the data if omitted
  annotations?: [{ heading?, text }],
  source?
}
```
