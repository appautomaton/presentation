# P09 Data Table: Slot Budgets

**Styles:** consulting · founder · sequoia
**For:** Structured numeric comparison: financials/benchmarks (consulting), pricing/cohorts (founder), burn/runway (sequoia).

**Slots:**
- `.section-tag`: <= 40 chars. Uppercase exhibit label (e.g., "EXHIBIT 3 | FINANCIAL ANALYSIS").
- `h2`: <= 110 chars.
- `.subtitle`: <= 90 chars.
- Header cells: <= 16 chars each.
- Row labels: <= 24 chars.
- Numeric cells: <= 10 chars. Give the column `align: 'right'`, so the digits line up.
- Delta cells: <= 10 chars. Start with + or − to get the theme's positive or negative color.
- Data rows: 6–8 + 1 summary (sequoia: <= 6 to preserve legibility).
- Callout: <= 230 chars. One reading of the table, below it.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Layout:** a native PowerPoint table. Column widths are relative weights, and rows share the height that is left.

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  columns: [{ label, width, align }],   // width: relative weight, normalized to fill content width; align: 'left' | 'right'
  rows: [{ cells: [string], highlight?, total? }],
  callout?: { text },
  source?
}
```
