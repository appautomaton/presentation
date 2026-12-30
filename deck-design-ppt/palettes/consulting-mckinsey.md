# McKinsey: Institutional Blue-Gray

Verdict-first, evidence-over-ornament. Navy header bar at top of every content slide. Clean charts, minimal annotation. One blue hue (HSL ~210°) at different lightness levels. No pure black.

## Core Palette

| Hex | Token | L | Use |
|---|---|---|---|
| `#0A0E14` | Midnight | 5% | Cover and divider backgrounds |
| `#123A63` | Navy | 25% | Header bar, action titles, chart bars |
| `#C7D5E5` | Structure | 80% | Panel borders, gridlines, evidence block strokes |
| `#E4EDF7` | Mist | 92% | Evidence fills, card backgrounds |
| `#F3F6FA` | Canvas | 97% | Default slide background |

## Text

| Hex | Token | L | Use |
|---|---|---|---|
| `#101A27` | Text | 10% | Body copy, headlines on light surfaces |
| `#4E6176` | Gray | 40% | Secondary text, annotations, axis labels |
| `#71859A` | Fine | 55% | Footnotes, source lines |

## Text Pairing

- On Canvas or white: Navy headlines, Text body.
- On Midnight: `#FFFFFF` first, Structure second.
- Fine for source lines and footnotes only.

## Charts

Navy bars by default. Gray (`#999999`) for secondary/comparator series. Data speaks for itself: minimal annotation. Green and red appear only when the data has an explicit good/bad semantic (e.g., variance waterfall steps). Do not add color for decoration.

## Typography

Delineate for everything, in its sans cut. Exhibit pages set their title in Delineate Serif, and their tables in Delineate Tabular so digits line up. The builder embeds the fonts it uses, so the deck keeps its typeface on another computer. They are ours, under the MIT licence in `libs/delineate/`. Delineate has no ≥ ≤ ≈ or †: PowerPoint borrows those from another font, so write "at least" or "about" in titles.

## Mode Variations

| Mode | What changes |
|---|---|
| **Working** | Add "DRAFT AND CONFIDENTIAL" footer. Section questions in subtitle. L2 density. |
| **Semi-polished** | Add "PRELIMINARY" tag top-right. High density (L3). Exhibit threading. |
| **Polished** | Clean, no working signals. L2–L3. Full institutional formatting. |

Colors and typography are the same across all modes.
