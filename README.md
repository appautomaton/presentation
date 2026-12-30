# Presentation Skills

**A business question goes in. A consulting-grade deck comes out, as an editable PowerPoint file or a PDF.**

Four agent skills for Claude Code, Codex and any agent that reads `SKILL.md`. They cover the argument, the visual identity and the finished slides.

![McKinsey-style page: "Wind and solar supplied two thirds of world electricity growth since 2019, and almost all of it in 2025", with two linked stacked charts, growth rates, a regional table and three conclusions](docs/samples/mckinsey.svg)

This page and the two below come from editable PowerPoint files. The data is real: [Our World in Data](https://github.com/owid/energy-data), downloaded in December 2026.

## What you get

- **Charts you can edit.** Right-click a chart in PowerPoint and change the data. Stacked totals follow. Charts, data tables and rating grids are native objects. Market maps, bubble matrices, 2×2s and workplans are drawn from shapes.
- **Numbers that hold.** The builder calculates totals, shares and growth. It stops when a breakout does not add up. The full pages also stop before a real value prints as zero, and when they have no room for the text.
- **Titles that carry the argument.** Each title states a finding. Read in order, the titles alone should make the case.
- **Typefaces that travel.** McKinsey- and Bain-style decks carry [Delineate](https://github.com/appautomaton/delineate), our own typeface, inside the file. PowerPoint shows it without an install. BCG-style decks use Trebuchet MS, which comes with Windows and macOS.

## Three house styles

McKinsey, BCG and Bain word a title and arrange a page differently. The styles here follow their public decks and carry no logos. [firm-voice.md](deck-design-ppt/references/firm-voice.md) shows one finding written three ways.

**BCG style.** The title runs on into the green panel, where the conclusion sits.

![BCG-style page: "Fossil power: China and India have raised output since 2019 while the others together cut it, but in 2025 both cut their output too", with a table of six power systems, bars for all power and clean power, and a small bridge of the 2025 change](docs/samples/bcg.svg)

**Bain style.** A bold topic opens the title, and red marks the one thing to remember.

![Bain-style page: "Coal: China and India generated 69% of the world's coal-fired power in 2025, and both grids emit more carbon per unit than the average", with a market map of output by system and source, carbon intensity bars and a conclusion](docs/samples/bain.svg)

Any page works in any style. A client identity from `brand-system` brings its own colors and typefaces.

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
| [deck-design-ppt](deck-design-ppt/) | A brief or storyboard, with or without an identity | An editable PPTX, from 24 slide patterns |
| [deck-design-pdf](deck-design-pdf/) | A brief or storyboard, with or without an identity | A PDF designed in HTML, with 46 chart examples to start from |

Each skill works alone. Together they pass plain files: the storyboard and `identity.js` go into either deck skill.

Decks build offline. Brand previews and custom palettes can request web fonts, so check the fonts in the exported PDF.

## Limits

- The deck is a strong draft. Check its claims against your sources before you present.
- Embedded fonts are tested in PowerPoint 16.115 for Mac and LibreOffice 26.8, not in PowerPoint for Windows.
- Chart axes are fixed. After a large change in Edit Data, build the page again: a taller column is cut off, and totals, targets and text outside the chart stay as they were.
- Chinese, Japanese and Korean text uses Microsoft YaHei, Yu Gothic or Malgun Gothic from Office. LibreOffice shows another typeface when they are missing.

## For maintainers

[AGENTS.md](AGENTS.md) has the repository rules and the contracts between skills. Run `node verify.js` before and after a change: it checks links, palettes and patterns, then builds real decks. After you change a chart example, run `node generate-previews.js`.

## License

[MIT](LICENSE). Bundled fonts and libraries keep their own licenses, stored beside their files.
