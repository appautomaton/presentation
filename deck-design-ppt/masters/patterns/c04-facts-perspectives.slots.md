# C04 Facts vs Perspectives: Slot Budgets (Consulting-only)

- **For:** left column = facts/data; right column = implications/recommendations.
- **Slots (budgets):**
  - `h2`: <= 140 chars.
  - Left bullets: 3–5; <= 90 chars.
  - Right bullets: 3–5; <= 90 chars.
  - Chart: about 3 categories; labels <= 10 chars.
  - Callouts: <= 120 chars each.
- **Chart:** native, drawn from `facts.chart`. Bars start at zero and keep their true length. Never adjust one for looks.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title,
  facts: { bullets: [string], chart?: { type, series, colors, ... } },
  perspectives: { bullets: [string], implication?, nextStep? },
  source?
}
```
