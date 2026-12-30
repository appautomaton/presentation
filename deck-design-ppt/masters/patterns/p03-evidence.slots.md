# P03 Evidence: Slot Budgets

**Styles:** consulting · founder · sequoia
**For:** Claim + chart proof: exhibit-driven (consulting), traction proof (founder), macro deterioration (sequoia).

**Slots:**
- `h2`: <= 120 chars.
- `.chart-axis-note`: <= 120 chars.
- `.chart-annotation`: <= 140 chars.
- Callouts: up to 3 (founder: 1–2). Each `.callout-secondary-text` <= 140 chars.
- Key takeaway: `.callout-text` <= 180 chars.
- **Note:** the chart is a native PowerPoint chart. Bars start at zero. `yMin` and `yMax` may add room, and the build stops if they would hide a bar or part of one. Use a line to look closer.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title,
  chart: { type, series, colors, yMin?, yMax?, yStep?, yTitle? },
  callouts: [{ label, text }],
  source?
}
```
