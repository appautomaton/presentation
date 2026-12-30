# P14 Horizontal Bar: Slot Budgets

## Title zone
- **Section tag**: ≤ 40 chars
- **Action title**: ≤ 90 chars; 2 lines max
- **Subtitle**: ≤ 80 chars; 1 line

## Bar data
- **Bars**: 4–12 rows (ranked list)
- **Label**: ≤ 35 chars (left of bar)
- **Value**: a number, negative allowed. One unit for the whole chart (e.g., "%", "M")
- **Highlight**: boolean; at most 1–2 bars highlighted per slide

## Sidebar (optional)
- **Title**: ≤ 26 chars
- **Bullets**: 1–3 blocks, ≤ 120 chars each. Give a block a `heading` when it carries its own point

## Source
- **Source line**: ≤ 80 chars

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  bars: [{ label, value, unit?, color?, highlight? }],
  maxValue?,       // end of the scale; never cuts off a longer bar
  decimals?,       // for display, 0 to 3; taken from the data if omitted
  sidebar?: { title?, bullets: [string | { heading?, text }] },
  source?
}
```
