# C02 Waterfall/Bridge: Slot Budgets (Consulting-only)

- **For:** start/end bridge with intermediate deltas.
- **Slots (budgets):**
  - `h2`: <= 140 chars.
  - `.subtitle`: <= 120 chars.
  - Exhibit title: <= 120 chars.
  - Step labels under the bridge: <= 16 chars each (2 lines max).
  - Callout bullets: 2–3 each; <= 80 chars.
- Use `value` for opening and closing totals. For each step, supply a signed `delta`. A zero delta means no change. A middle bar with only `value` uses it as the signed change.
- The closing total must equal the opening total plus all changes. The builder rejects a mismatch before writing the deck.
- Each category label includes the signed movement. If values change, rebuild from the input so labels and floating bar positions stay in sync.
- Use `color` for a deliberate override. Otherwise totals, gains and losses take their colors from the theme.
- Source line (`source`): <= 110 chars, single line (footer lane, shrink-to-fit).

**Data schema:**
```js
{
  sectionTag?, title, subtitle?,
  bars: [{ label: 'Start', value: 79 }, { label: 'New', delta: 15 },
         { label: 'Lost', delta: -10 }, { label: 'End', value: 84 }],
  panels?: [{ title, bullets: [string] }],
  source?
}
```
