# C01 Multi-evidence: Slot Budgets (Consulting-only)

- **For:** dense "exhibit + metrics + sidebar" consulting page.
- **Slots (budgets):**
  - `h2` action title: <= 140 chars (this layout can carry a longer title).
  - `.subtitle`: <= 90 chars.
  - Exhibit kicker/title: kicker is fixed; title <= 110 chars.
  - Chart groups: 3–5. `xlab` <= 10 chars.
  - Metrics: exactly 3 cards.
    - `.metric-value`: <= 12 chars.
    - `.metric-label`: <= 60 chars (2 lines max).
  - Sidebar bullets: 3–5 per box; each <= 80 chars.
- **Chart:** native, drawn from `chart`. Bars start at zero.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  chart: { type, series, colors, ... },
  metrics?: [{ label, value }],
  sidebar: { drivers: [string], implications?: [string] },
  source?
}
```
