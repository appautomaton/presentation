# P04 Scorecard: Slot Budgets

**Styles:** consulting (6 cards) · founder (5 cards) · sequoia (6 cards)
**For:** KPI dashboard: health check (consulting), traction metrics (founder), damage assessment (sequoia).

**Slots (per card):**
- `.section-tag`: <= 40 chars. Uppercase exhibit label.
- `h2`: <= 90 chars.
- `.title-context`: <= 120 chars (consulting).
- `.card-label`: <= 22 chars.
- `.card-number`: <= 10 chars.
- `.card-trend`: <= 55 chars.
- `.card-benchmark`: <= 55 chars (italic).
- `.summary-text`: <= 240 chars (consulting only).
- `statusColor` accepts `green`, `amber` and `red` for the theme’s positive, caution and negative colors. You can also pass a six-digit RGB color or a PptxGenJS scheme color.

The grid has up to three cards per row. Check the assessment and footer together on a six-card slide.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  cards: [{ label, value, trend?, benchmark?, statusColor? }],
  assessment?, source?
}
```
