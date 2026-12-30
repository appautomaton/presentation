# C03 Evaluation Grid: Slot Budgets (Consulting-only)

- **For:** criteria × options, as a native table with color fills.
- **Slots (budgets):**
  - `h2`: <= 140 chars.
  - `.subtitle`: <= 110 chars.
  - Criteria (rows): 6–9; each criterion label <= 24 chars.
  - Options (cols): 3–5; option header <= 12 chars.
  - Score cells: use a constrained vocabulary:
    - Recommended labels: `Strong`, `Mixed`, `Weak`, `High`, `Low`.
    - Max 7 characters per score cell.
  - Sidebar bullets: 3–5; <= 80 chars. A Chinese character counts as two. The type steps down to 11pt for long text, and the build stops if it still does not fit.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  columns: [string],                          // option names
  rows: [{ criteria, ratings: [string] }],     // rating text per column
  ratingColors?: { Strong: hex, Mixed: hex, Weak: hex },
  sidebar?: { title, bullets: [string | { heading?, text }] },
  source?
}
```
