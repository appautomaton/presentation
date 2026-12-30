# Deck Design: Native PPTX Builder

A modular JS build kit that generates professional slide decks as native editable PowerPoint files. Five style families (McKinsey, BCG, Bain, Founder, Sequoia) share one set of pattern functions: the palette controls the visual identity.

**Entry point:** `SKILL.md`: routing, composition rules, algorithm.

## Structure

```
deck-design-ppt/
├── SKILL.md                           ← operational playbook (agent reads this first)
├── masters/                           ← JS build kit (the core)
│   ├── index.js                       ← createDeck(palette, slides, output) orchestrator
│   ├── grid.js                        ← spatial constants (margins, body zone, footer)
│   ├── theme.js                       ← palette → theme object (colors, fonts, flags)
│   ├── layouts.js                     ← slide masters parameterized by theme
│   ├── native.js                      ← shared native charts, tables and sidebar
│   ├── frames.js                      ← house frames for full pages: title, navigation, side column
│   └── patterns/                      ← 24 pattern functions + slot budgets
│       ├── p01-cover.js … p15-bubble-matrix.js
│       ├── c01-multi-evidence.js … c09-market-mix.js
│       └── *.slots.md                 ← character budgets per pattern
├── palettes/                          ← pre-built color + typography systems
│   ├── consulting-mckinsey.md
│   ├── consulting-bcg.md
│   ├── consulting-bain.md
│   ├── founder.md
│   └── sequoia.md
├── references/                        ← quality layer + firm style guides
│   ├── craft.md                       ← density levels, typography, evidence layering
│   ├── mckinsey.md
│   ├── bcg.md
│   └── bain.md
├── composite-reference-decks/         ← 3 worked example decks (HTML: narrative arc reference only, not used at runtime)
│   ├── bain-spatial-defense/
│   ├── bcg-spatial-intelligence-command/
│   └── mckinsey-visual-reasoning/
└── libs/                              ← Vendored fonts and icons (FontAwesome, Delineate, Arimo, etc.)
```

## Quick Start

```javascript
// <this-skill> = the skill's base directory (e.g. ~/.claude/skills/deck-design-ppt)
const { createDeck } = require('<this-skill>/masters');

createDeck('consulting-mckinsey', [
  { pattern: 'p01-cover', data: { title: 'Deck Title', subtitle: '...' } },
  { pattern: 'p04-scorecard', data: { title: '...', cards: [...] } },
  { pattern: 'p03-evidence', data: { title: '...', chart: {...} } },
  { pattern: 'p08-closer', data: { title: '...', nextSteps: [...] } },
], 'output/deck.pptx');
```

Change `'consulting-mckinsey'` to `'consulting-bcg'`, `'consulting-bain'`, `'founder'`, or `'sequoia'`: same patterns, different visual identity.

## Prerequisites

- Node.js 18 or later. Run `npm install` inside this folder once
- To check finished decks: the `pptx` skill, which needs uv, LibreOffice and Poppler. Decks build without it

## Key Concepts

- **Pattern**: a named communication move (p01–p15) or consulting composition (c01–c09)
- **Palette**: color + typography system that controls the visual identity
- **Theme**: runtime object derived from palette, passed to masters and pattern functions
- **Grid**: shared spatial constants for the margins and the body zone
- **House frame**: the chrome of a full page (`c08`, `c09`): panel, split or tabs. The palette picks it, a client identity can choose
- **Slot budget**: character limits per text element in a pattern (loaded just-in-time)
- **Density level**: L1 Narrative → L2 Structured → L3 Dense (governs composition rules)

## Pitfalls when you extend the builder

Each of these produced a deck that looked fine at first.

- **Round for display only.** Totals built from rounded parts drift by 0.1 and contradict the table beside them. Pass full precision and let the number format round.
- **Test with real data, at the edges of the slot budget.** Made-up data has short names and five periods. Seven periods and a long series name are what break a layout.
- **Table cell margins are inches, text box margins are points.** A cell margin of `3` makes the table wider than the slide.
- **Combo charts take their options as the second argument**, `addChart([...types], options)`. With a third argument the position is ignored and the charts pile up in the corner.
- **Text with several styles needs the normalizer.** PptxGenJS repeats paragraph properties before every run, which strict readers reject. Always export through `createDeck()`.
- **Embedding a font takes a flag as well as the file.** Without `embedTrueTypeFonts="1"` in `presentation.xml`, PowerPoint 16.115 on a Mac named our font in the ribbon and drew another one. LibreOffice needs the same flag.
- **Totals must be formulas.** A typed total stays put when someone edits the chart data. The exporter writes the totals of the stacked patterns, `c07` and `p13`, as `SUM` formulas and leaves every other column alone.
- **Fill every slot to its documented limit once.** Short sample text hides the page that breaks. Our first budgets for the side column were a third too generous.
- **Chinese, Japanese and Korean need their own typeface name.** PptxGenJS writes the Latin font for them, and PowerPoint then picks a serif. The exporter names Microsoft YaHei, Yu Gothic or Malgun Gothic, run by run. Text in Chinese characters alone follows its slide, then the deck. Set `eastAsian` in the theme to a typeface, or to `{ lang: 'ja-JP', typeface }`, to decide it yourself.
- **Try every theme.** A page with a fixed white background was unreadable in the one dark palette.
- **Never commit a page rebuilt from a client deck,** even as a coding example. Use invented data.
- **A check that has never failed proves nothing.** Break the code once and see the check catch it.
