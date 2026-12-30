# PDF deck skill

This skill builds a slide deck from HTML and CSS and saves it as a PDF. Use it when the look of the slides matters more than editing them later, because web pages give you finer control over layout and typography than PowerPoint does. If people need to change the deck afterwards, use `deck-design-ppt`. Both skills offer the same consulting, founder and sequoia styles.

The agent starts with `SKILL.md`, and that file tells it which of the others to open.

## How a deck gets built

1. The agent writes a build script that calls `createDeck()` from `engine/`.
2. Each slide in that script is a piece of HTML. It can use Tailwind classes, the colors of the palette, and ECharts for charts.
3. The engine puts the slides into one web page, together with the bundled fonts and icons.
4. Playwright opens the page in Chrome and prints it to PDF. A slide is 1280 × 720 pixels unless you ask for another size.

```js
// <this-skill> = the skill's base directory (e.g. ~/.claude/skills/deck-design-pdf)
const { createDeck } = require('<this-skill>/engine');

createDeck({
  palette: 'consulting-mckinsey',
  title: 'Strategy Update',
  output: 'output/strategy.pdf',
  width: 1024,
  height: 576,
  slides: [
    `<div class="flex flex-col items-center justify-center h-full bg-[var(--surface-dark)]">
       <h1 class="text-5xl font-bold text-white tracking-tight">Strategy Update</h1>
       <p class="text-xl text-[var(--accent-light)] mt-4">Q1 2026 Review</p>
     </div>`,

    `<div class="flex flex-col h-full">
       <div class="px-14 pt-10 pb-4 border-t-4 border-[var(--accent)]">
         <h2 class="text-3xl font-semibold text-[var(--text)]">Key Finding</h2>
       </div>
       <div class="flex-1 px-14 grid grid-cols-2 gap-8">
         <div><!-- left column --></div>
         <div><!-- right column --></div>
       </div>
     </div>`,
  ],
});
```

## Where things are

```
deck-design-pdf/
├── SKILL.md                    the instructions, start here
├── ghost-deck.md               how to write the argument before any slide exists
├── engagement-archetypes.md    eight kinds of consulting project and how their decks run
├── skeletons/                  an outline for each of those eight
├── chart-taxonomy.md           which chart to use for what you want to show
├── evidence-recipes.md         ten ways to arrange evidence on a slide
├── firm-dna.md                 what McKinsey, BCG and Bain do differently
├── density-adaptation.md       how much to put on a slide
├── build-reference.md          how to write the HTML, the type sizes and the charts
├── engine/                     the code that turns the slides into a PDF
├── examples/                   46 charts for the agent to learn from
├── palettes/                   seven sets of colors and fonts
└── vendor/                     Tailwind, ECharts, Font Awesome and the fonts
```

## The chart examples

Each file in `examples/` is one chart, not a whole slide. It exports:

- `id`, `title`, `tier`, `proves` and `data`
- `sectionLabel`, `actionTitle`, `source` and `exhibitId`, for the slide around it
- `minSize`, if the chart needs a minimum width
- `renderExhibit({ tokens })`, which takes `{ width, height }` and returns the HTML with its chart script

An example uses no other file. The comments mark the three places to edit (the brand colors, the data and the size limits), and the top of the file lists the ECharts problems it already works around.

The charts adjust to the space they get. Text grows with the width, from 300 to 1120 pixels, but stays between a smallest and a largest size. Bars get thinner when there are more of them. When a chart becomes too narrow, it wraps its labels or moves the legend.

`node generate-previews.js` in the root folder draws every example at 540 × 540. With `--all` it also draws them at 300 × 300 and 720 × 720.
