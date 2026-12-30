# Working on the presentation skills

Read this before you change anything in this repository. You don't need it to make a deck, because each skill has its own instructions in `SKILL.md`.

## The four skills

| Skill | What it does | What you get |
|---|---|---|
| `consultant` | Works out the argument and writes the storyboard | Markdown |
| `brand-system` | Settles the colors, the typefaces and the visual style | `brand-brief.md`, `identity.js` and a preview PDF |
| `deck-design-pdf` | Builds the deck from HTML and CSS | A PDF |
| `deck-design-ppt` | Builds the deck with PptxGenJS | A PowerPoint file that people can edit |

The storyboard and the identity can go into either deck skill.

## Rules for the whole repository

1. **Keep notes for maintainers out of the skill folders.** A skill folder holds what the agent needs while it works, which is `SKILL.md`, the reference files, the engine, and the bundled fonts and libraries. A `README.md` or a `TODO.md` can stay there too. Never add a `CLAUDE.md` or an `AGENTS.md`, because agents load those two names automatically and our notes would end up in the user's session. They belong in this file.
2. **Keep `SKILL.md` short.** The agent reads the whole file every time, so we put the details in reference files that it opens when it reaches that step. The output requirements and quality checks go at the end of `SKILL.md`, where the model is most likely to remember them.
3. **Give the model a question to answer.** Telling it to "synthesize well" changes nothing. Asking "If you remove your strongest finding, does the recommendation change?" makes it check its own work.
4. **Leave out facts that go out of date,** such as this year's design trends, benchmark figures or lists of articles. Write down how to judge them, and tell the model to search for current numbers when it needs them.
5. **When you change what one skill hands to another, update both sides in the same commit.** We got this wrong twice. We shipped the identity file before any skill could read it, and we deleted a helper module that five documents still told agents to use. Neither mistake caused an error.
6. **Load modules from `<this-skill>` in build script examples.** It stands for the folder the skill is in. Agents run these scripts from the user's folder, where a relative path would break. Each skill has its own `package.json` and `node_modules/`.
7. **Look in `vendor/` before you mention a library version.** The agent will follow the documentation for whatever version we name.
8. **Let the content fill the slide.** When a slide feels crowded, take things off it and make the rest bigger. Both deck skills say this, so if you change it in one, change it in the other.
9. **Watch the examples in prompts, because the model copies them word for word.** Keep em dashes out of slide titles, and leave out the fonts that every AI tool picks. We still have older examples to check.
10. **Write the way you would explain it to a colleague.** Say what the thing does and what happens when it goes wrong. If a sentence would work as a slogan, rewrite it.

## What the skills hand to each other

**The storyboard** goes from `consultant` to a deck skill. It states the deck's main point in one sentence and lists the three or four sections, the density level and the firm style. Every slide has a title and a description of what it needs to prove, and the data comes along. A storyboard never names a chart type or a data shape, because the deck skill decides how to show things. You'll find the full definition in `consultant/SKILL.md` §10.

**The identity** goes from `brand-system` to a deck skill. `identity.js` exports the `style` (`institutional`, `modern`, `dark`, `bento`, `editorial` or `data-forward`), the palette, the `fonts`, an optional `firm`, and `toCSS()`. `deck-design-pdf` saves the output of `toCSS()` as `palettes/{name}.css`. `deck-design-ppt` registers the identity in `THEMES`, with the `#` taken off the colors. Both explain the steps in their `SKILL.md`, under "Brand identity intake" and "Identity intake".

**The chart examples** stay inside `deck-design-pdf`. Every file in `examples/` exports its metadata and `renderExhibit({ tokens })`, where `tokens` is `{ width, height }`, and it runs without any of the other files. We removed the shared helper `_shared.js` on purpose, so please don't bring it back. To check an example, look at its preview.

**A finished PowerPoint file** goes to the `pptx` skill for checking. Validate the file first, then look at every slide at full size. Use the thumbnail grid to judge the order of the slides. Keep the review images in a temporary folder.

## Notes on each skill

### consultant

This skill writes the argument and leaves the visuals alone. A slide description says what to compare, break down or evaluate, and the deck skill picks the chart.

**Don't shorten the six files in `references/firms/`.** They are our exclusive notes on how each firm runs a project, and they go into more detail than a model gives you when you ask. We normally cut anything the model already knows, but that test doesn't work here. In the other files, skip textbook definitions and fixed benchmarks, and explain each concept in one place only.

The agent always loads `SKILL.md`, and it loads the method files for most tasks. It opens a firm's process file when the user wants to work that firm's way, and the domain files and examples when it needs them. Our next job here is to try the examples on real work.

### deck-design-pdf

The argument comes before any HTML. The agent first writes a ghost deck, which is the list of slide titles and what each slide will show. Read the titles in order and fix the argument there, then look at the exported pages after the build.

The examples are there to learn from. The agent reads one, writes its own HTML, and calls only `engine/index.js`. It never imports an example.

Slide text and chart text get their sizes in two different ways, so keep them apart. Slide HTML uses Tailwind's type classes. ECharts needs plain numbers, and each chart works them out between a minimum and a maximum.

Each slide is a CSS grid (`auto minmax(0,1fr) 48px`), so long content can't push the footer off the page. If you can rule out a mistake like this in the code, do that before you write another instruction about it.

When you add a palette, add a row for it to the style table in `SKILL.md` as well. The agent can't choose a palette it has never read about. We keep the open work in `deck-design-pdf/TODO.md`, so bring that list up to date after a refactor. After you change an example or the bundled ECharts, regenerate the previews and look at the JPGs.

### deck-design-ppt

People choose this skill because they want to edit the deck afterwards. Everything on a slide has to be a real PowerPoint object, and we use an image only for things PowerPoint can't draw.

We build on PptxGenJS 4.0.1. It works well, but one person maintains it and new versions are rare. When it writes something wrong, we correct the file afterwards in `pptxgenjs-repairs.js` or work around it in the pattern. The documents repository uses the same repairs, and its copy is the one to edit. Its `AGENTS.md` says how to copy it here and how to update PptxGenJS. `normalize-export.js` calls the repairs and then adds what our own decks need: label colors, totals, fonts and Asian typefaces. It can also turn text on its side with `textDirection`, which helps with labels in workplans and matrices.

Most patterns share one grid. They fill the space between the title and the footer, and the slide master draws the rest. The full pages `c08` and `c09` are different. There, `frames.js` draws the title, the side column and the notes, because we lay them out together.

PowerPoint won't move other things out of the way when a text gets longer, so the text runs over them. That's why each pattern has a `*.slots.md` file that says how many characters fit, and the agent reads it just before it builds the slide. In most patterns, don't guess how tall a text will be. Anchor it to the edge of its area with `valign` and `fit: 'shrink'`. The full pages estimate the height themselves and stop the build when a text is too long.

### brand-system

This skill decides what the brand looks like, and the deck skills work out how to use it on slides. `brand-brief.md` is the original, and `identity.js` is made from it. The preview PDF shows decisions we've already made, so don't try out new ideas there.

Two files need work more than anything else in the repository. `typography-guide.md` keeps sending people to fonts that every AI tool picks (Inter, Instrument Serif, Playfair Display), so it needs a list of fonts to avoid and more to choose from. `design-landscape.md` describes the trends of 2025 and 2026, which breaks rule 4.

## Commands

Run these from the root of the repository.

- **`node verify.js`** checks the links, the examples, the palettes, the patterns and the files the skills hand to each other. Then it builds real decks and a brand preview. Run it before and after you change any of those. When a check fails, you've either broken something and need to fix it, or you changed it on purpose and need to update the check in the same commit. `--quick` skips the builds.
- **`node generate-previews.js [--all] [example-id]`** draws the previews of the chart examples.
- **`npm install`** has to run inside each skill folder that has a `package.json`.

`engine/render.js` exists twice, in `brand-system` and in `deck-design-pdf`. Keep the two copies identical. `verify.js` compares them.
