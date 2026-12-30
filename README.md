# Presentation Skills

**A business question goes in. A consulting-grade deck comes out, as an editable PowerPoint file or a PDF.**

Four agent skills for Claude Code, Codex and any agent that reads `SKILL.md`. They cover the argument, the visual identity and the finished slides.

![Slide titled "Wind and solar supplied two thirds of world electricity growth since 2019, and almost all of it in 2025", with two stacked charts, growth rates, a regional table and three conclusions](docs/samples/exhibit.svg)

| | |
|---|---|
| ![Stacked columns of solar output by region, 2019 to 2025, with totals and three takeaways](docs/samples/stacked.svg) | ![Ranked bars of the wind and solar share in ten countries, with the Netherlands and Germany highlighted](docs/samples/ranked.svg) |
| ![Table of the eight largest electricity producers, with Brazil highlighted](docs/samples/table.svg) | ![Line chart of solar output indexed to 2019 for China, India, the United States and the EU](docs/samples/pdf.svg) |

These previews show four slides exported from PowerPoint decks and one from a PDF, not mock-ups. The data is real: [Our World in Data](https://github.com/owid/energy-data), downloaded in December 2026.

## What you get

- **Charts you can edit.** Right-click a chart in PowerPoint and change the data. Stacked totals follow. Bars, tables and rating grids are native objects; bubble matrices, 2×2s and workplans are drawn from shapes.
- **Numbers that hold.** The builder calculates totals and growth. It stops when a breakout does not add up. The exhibit, stacked, ranked and bubble pages also stop before they print a chart value as zero.
- **Titles that carry the argument.** Each title states a finding. Read in order, the titles alone should make the case.
- **Three house styles.** McKinsey, BCG and Bain differ in how they word a title and arrange a page. [firm-voice.md](deck-design-ppt/references/firm-voice.md) shows one finding written three ways.
- **Typefaces that travel.** McKinsey-style decks carry [Delineate](https://github.com/appautomaton/delineate), our own typeface, inside the file. PowerPoint shows it without an install.

## Install

```sh
git clone https://github.com/appautomaton/presentation.git ~/skills/presentation
cd ~/skills/presentation

# Claude Code. For Codex, use ~/.codex/skills
mkdir -p ~/.claude/skills
for s in consultant brand-system deck-design-pdf deck-design-ppt; do ln -s "$(pwd)/$s" ~/.claude/skills/$s; done

# The three skills with a build engine
for s in brand-system deck-design-pdf deck-design-ppt; do (cd $s && npm install); done
```

| You need | consultant | deck-design-ppt | deck-design-pdf | brand-system |
|---|---|---|---|---|
| Node.js 18 or later | no | yes | yes | yes |
| Google Chrome | no | no | yes | yes |

Without Chrome, run `npx playwright install chromium` once in the skill that needs it.

Then ask your agent, for example:

> Build a five-slide McKinsey-style deck in PowerPoint from `sales.csv`. The board has to decide where to open the next three stores.

To check a finished PPTX, the agent uses the `pptx` skill from [document-SKILLs](https://github.com/appautomaton/document-SKILLs), which needs uv, LibreOffice and Poppler. Decks build without it.

## The skills

| Skill | Give it | It returns |
|---|---|---|
| [consultant](consultant/) | A business question and your data | A storyboard: the argument, and what each slide has to prove |
| [brand-system](brand-system/) | Brand material, or nothing yet | `brand-brief.md`, `identity.js` with the palette and typefaces, and a preview PDF |
| [deck-design-ppt](deck-design-ppt/) | A brief or storyboard, with or without an identity | An editable PPTX, from 22 slide patterns |
| [deck-design-pdf](deck-design-pdf/) | A brief or storyboard, with or without an identity | A PDF designed in HTML, with 46 chart examples to start from |

Each skill works alone. Together they pass plain files: the storyboard and `identity.js` go into either deck skill.

Decks build offline. Brand previews and custom palettes can request web fonts, so check the fonts in the exported PDF.

## Limits

- The deck is a strong draft. Check its claims against your sources before you present.
- Embedded fonts are tested in PowerPoint 16.115 for Mac and LibreOffice 26.8, not in PowerPoint for Windows.
- Bold Chinese text can fall back to a different typeface from the text around it. Set a Chinese font in PowerPoint if you see this.

## For maintainers

[AGENTS.md](AGENTS.md) has the repository rules and the contracts between skills. Run `node verify.js` before and after a change: it checks links, palettes and patterns, then builds real decks. After you change a chart example, run `node generate-previews.js`.

## License

[MIT](LICENSE). Bundled fonts and libraries keep their own licenses, stored beside their files.
