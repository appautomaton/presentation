# PowerPoint deck skill

This skill builds a slide deck as a PowerPoint file that people can edit. It has 24 kinds of page, which we call patterns, and five styles: McKinsey, BCG, Bain, founder and sequoia. Every pattern works in every style.

The agent starts with `SKILL.md`, which helps it pick a style and a pattern for each slide.

## Try it

You need Node.js 18 or later. Run `npm install` in this folder once, and then:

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

To see the same slides in another style, change `'consulting-mckinsey'` to `'consulting-bcg'`, `'consulting-bain'`, `'founder'` or `'sequoia'`.

The agent checks the finished deck with the `pptx` skill, which needs uv, LibreOffice and Poppler. You can build decks without it.

## Where things are

```
deck-design-ppt/
├── SKILL.md                 the instructions, start here
├── masters/                 the code that builds the deck
│   ├── index.js             createDeck(palette, slides, output)
│   ├── theme.js             the colors and fonts of each style
│   ├── grid.js              the margins and the area that a pattern can fill
│   ├── layouts.js           the slide masters
│   ├── frames.js            title, side column and notes of the full pages
│   ├── native.js            charts and tables that several patterns share
│   ├── normalize-export.js  finishes the file: labels, totals, fonts
│   ├── pptxgenjs-repairs.js corrects the mistakes of PptxGenJS, same file as in the documents repository
│   ├── embed-fonts.js       puts the fonts into the file
│   └── patterns/            the 24 patterns, each with a .slots.md that says how much text fits
├── palettes/                when to use each style, and its colors
├── references/              how each firm writes and lays out slides, and how to fill them
└── libs/                    the bundled fonts and icons
```

## Words we use

- A **pattern** is one kind of page. `p01` to `p15` suit any deck, and `c01` to `c09` are denser pages for consulting work.
- A **palette** is a style's colors and fonts. The code turns it into a **theme**.
- A **house frame** is the layout around a full page (`c08` and `c09`). There are three: `panel`, `split` and `tabs`. The palette picks one, and a client's own identity can choose another.
- A **slot** is a place for text in a pattern. Its limit is in the pattern's `.slots.md` file.
- The **density level** says how much goes on a slide, from L1 (one message) to L3 (several pieces of evidence).

## Mistakes we have made

We have had to fix each of these at least once.

- **We added up rounded numbers.** The total was off by 0.1 and didn't match the table next to it. Pass the exact values and let the number format round them.
- **We tested with made-up data.** Invented names are short, and there are always five periods. Real data had seven periods and a long series name, and the layout broke. Fill every slot to its limit at least once.
- **We mixed up units.** PptxGenJS measures table cell margins in inches and text box margins in points. A cell margin of `3` makes the table wider than the slide.
- **We gave a combo chart three arguments.** It takes two, `addChart([...types], options)`. With three, PptxGenJS ignores the position and stacks the charts in the corner.
- **We exported without `createDeck()`.** PptxGenJS repeats some settings when a paragraph has several styles, and stricter programs refuse to open the file. `createDeck()` corrects that.
- **We embedded a font and forgot the flag.** Without `embedTrueTypeFonts="1"` in `presentation.xml`, PowerPoint 16.115 for Mac showed the name of our font and drew a different one. LibreOffice needs the flag too.
- **We typed chart totals as numbers.** They stayed the same when someone edited the chart. `c07` and `p13` now write them as `SUM` formulas.
- **We left Chinese, Japanese and Korean text in the Latin font.** PowerPoint then picks a serif font by itself. The exporter now names Microsoft YaHei, Yu Gothic or Malgun Gothic for each piece of text. If a text has only Chinese characters, it follows the slide it's on, and then the rest of the deck. To decide this yourself, set `eastAsian` in the theme to a font, or to `{ lang: 'ja-JP', typeface }`.
- **We looked at one theme only.** A page with a white background was unreadable in the dark style. Try all five.

When you add a check, break the code on purpose once and make sure the check notices.

Never commit a page that you rebuilt from a client's deck, even as an example. Use invented data.
