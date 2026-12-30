# P15 Bubble Matrix: Slot Budgets

## Title zone
- **Section tag**: ≤ 40 chars
- **Action title**: ≤ 90 chars; 2 lines max
- **Subtitle**: ≤ 80 chars; 1 line

## Matrix dimensions
- **Columns**: 3–7 (each with label + optional color)
- **Column label**: ≤ 15 chars
- **Rows**: 2–5
- **Row label**: ≤ 15 chars

## Bubble sizing
- Area-proportional: diameter = refDiam × √(value / refValue)
- Default reference: value 10 → 0.6" diameter
- Values of 0 produce no bubble (skipped). Negative values stop the build
- All bubbles and the key shrink by one factor when the largest would touch its neighbor
- The value sits inside a bubble wider than 0.47", or beside it when it does not fit. All labels share one size, 12 pt down to 9. If they still do not fit, all bubbles and the key shrink together, to 55% at most, and then the build stops
- Labels show no decimals from 100 up, one at most from 1 up, and two significant digits below 1. Values under 0.00005 stop the build: use a smaller unit

## Sidebar (optional)
- **Title**: ≤ 20 chars (e.g., "KEY INSIGHT")
- **Bullets**: 2–4 items, ≤ 60 chars each

## Source
- **Source line**: ≤ 80 chars

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  columns: [{ key, label, color? }],
  rows: [{ key, label }],
  values: { [rowKey]: { [colKey]: number } },  // value drives bubble size
  referenceValue?: number,        // value that produces the reference diameter (default: 10)
  unit?: string,                  // after the reference value in the key (default: '%')
  referenceDiameter?: number,     // diameter in inches at referenceValue (default: 0.6)
  sidebar?: { title, bullets: [string | { heading?, text }] },
  source?
}
```
