# Presentation Skills

Four skills for making slide decks with Claude Code, Codex, or any other agent that reads `SKILL.md`. You give the agent your question and your data. It works out what the deck should say, then builds the slides as a PowerPoint file you can edit, or as a PDF.

![McKinsey-style page: "Wind and solar supplied two thirds of world electricity growth since 2019, and almost all of it in 2025", with two linked stacked charts, growth rates, a regional table and three conclusions](docs/samples/mckinsey.svg)

We made this page and the two further down with the PowerPoint skill. The numbers come from [Our World in Data](https://github.com/owid/energy-data), which we downloaded in December 2026.

## What the PowerPoint files are like

You can right-click a chart and change its data in PowerPoint, and in a stacked chart the totals change with it. Data tables and rating grids are ordinary PowerPoint tables. We draw market maps, bubble matrices, 2×2s and workplans from shapes, so you'll need to build those pages again when their numbers change.

The builder adds up the totals and works out the shares and growth rates from your data. If you break a number down and the parts don't add up to it, the build stops and tells you what it got. On the full pages, like the three shown here, it also stops when it has no room for your text, or when rounding would turn a real value into zero.

Each slide title says what the slide found. Someone who reads only the titles should still be able to follow the argument.

The McKinsey and Bain styles use [Delineate](https://github.com/appautomaton/delineate), a typeface we made. It's inside the PowerPoint file, so nobody has to install it. The BCG style uses Trebuchet MS, which comes with Windows and macOS.

## McKinsey, BCG and Bain styles

The three firms write their titles and lay out their pages differently. We based these styles on their publicly available decks and left out the logos. If you want to see the difference in words, [firm-voice.md](deck-design-ppt/references/firm-voice.md) writes the same finding the way each firm would.

The page at the top is in the McKinsey style. This one is in the BCG style, where the title continues into the green panel and the explanation goes underneath:

![BCG-style page: "Fossil power: China and India have raised output since 2019 while the others together cut it, but in 2025 both cut their output too", with a table of six power systems, bars for all power and clean power, and a small bridge of the 2025 change](docs/samples/bcg.svg)

In the Bain style, the title starts with the topic in bold. Here the red outline marks the coal power that the title is talking about:

![Bain-style page: "Coal: China and India generated 69% of the world's coal-fired power in 2025, and both grids emit more carbon per unit than the average", with a market map of output by system and source, carbon intensity bars and a conclusion](docs/samples/bain.svg)

You can use any page in any of these styles, or with your own colors and typefaces, which you set up with `brand-system`.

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

If you don't have Chrome, run `npx playwright install chromium` inside `deck-design-pdf` or `brand-system` before you use it.

Then tell your agent what you need. For example:

> Build a five-slide McKinsey-style deck in PowerPoint from `sales.csv`. The board has to decide where to open the next three stores.

The agent checks a finished PowerPoint file with the `pptx` skill from [document-SKILLs](https://github.com/appautomaton/document-SKILLs), which needs uv, LibreOffice and Poppler. You can build decks without it.

## The four skills

| Skill | What you give it | What you get |
|---|---|---|
| [consultant](consultant/) | A business question and your data | A storyboard with the argument and what each slide has to prove |
| [brand-system](brand-system/) | Your brand material, or nothing if you're starting fresh | `brand-brief.md`, `identity.js` with the palette and typefaces, and a preview PDF |
| [deck-design-ppt](deck-design-ppt/) | A brief or a storyboard, and an identity if you have one | An editable PowerPoint file, built from 24 slide patterns |
| [deck-design-pdf](deck-design-pdf/) | A brief or a storyboard, and an identity if you have one | A PDF designed in HTML, with 46 chart examples for the agent to learn from |

You can use each skill by itself. If you use them together, the storyboard and `identity.js` go into whichever deck skill you choose.

You can build decks offline. Brand previews and custom palettes may load fonts from the web, so check that your PDF shows the right ones.

## Before you present

- Treat the deck as a draft, and check what it says against your sources.
- We've tested the embedded fonts in PowerPoint 16.115 for Mac and in LibreOffice 26.8. We haven't tested them in PowerPoint for Windows.
- The chart axes don't adjust themselves. If you make a column much taller, PowerPoint cuts it off at the top. The totals, targets and text around the chart stay the same too, so build the page again after a big change.
- Chinese, Japanese and Korean text uses fonts that come with Office (Microsoft YaHei, Yu Gothic and Malgun Gothic). LibreOffice shows a different font if you don't have them.

## Changing the skills

Start with [AGENTS.md](AGENTS.md), which explains how the repository is organized and what the skills hand to each other. Run `node verify.js` before and after your change. If you changed a chart example, run `node generate-previews.js` too.

## License

[MIT](LICENSE). The bundled fonts and libraries have their own licenses, which are stored next to them.
