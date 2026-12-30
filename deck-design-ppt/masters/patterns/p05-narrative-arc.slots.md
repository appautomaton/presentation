# P05 Narrative Arc: Slot Budgets

**Styles:** consulting · founder · sequoia
**For:** a sequence of milestones on a line. It draws no values: use a chart pattern for a time series.

**Slots:**
- `h2`: <= 120 chars.
- `.subtitle`: <= 120 chars.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title,
  milestones: [{ label, year, description, highlight? }],
  source?
}
```
