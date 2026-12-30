# Consultant skill

This skill helps an agent work through a business question the way a consulting team would, and then write down the result. It produces text: an analysis, an executive summary, a decision memo, or a storyboard for a deck. It doesn't draw anything. For slides, hand the storyboard to `deck-design-ppt` or `deck-design-pdf`.

## What you can ask for

- **Break down a problem.** The agent splits the question into parts that don't overlap, says what it expects to find in each one, and plans how to check it.
- **Analyze a strategy question,** such as the size of a market, the position of a competitor or the case for an investment. There is extra guidance for pricing, acquisitions, due diligence, risk, customers, organizational change, performance measures and financial analysis.
- **Work the way one firm does.** McKinsey, BCG and Bain run a project differently, and the agent can follow any of the three. If you don't name one, it suggests a firm that suits the problem, or uses a general method.
- **Write the result for the people who will read it,** including investors, a leadership team or a conference audience.

The skill also has notes on healthcare, defense, financial services, software, manufacturing and energy, where the usual methods can lead you to a wrong answer.

## Where things are

The agent always reads `SKILL.md`, which tells it which of the other files to open for the task. It never loads everything at once.

```
consultant/
├── SKILL.md                 the instructions, and a table that says which file to open when
├── examples/                worked examples: issue trees, market sizing, a storyboard, a decision memo and more
└── references/
    ├── method/              how to think, choose a framework and write (used for most tasks)
    ├── firms/               for each firm, how it runs a project (process.md) and its frameworks (catalog.md)
    ├── domains/             pricing, acquisitions, risk and the other subjects above
    └── contexts.md          pitches, internal strategy and public talks
```

The skill has no code and nothing to install. The [main README](../README.md) explains how to link it to your agent.
