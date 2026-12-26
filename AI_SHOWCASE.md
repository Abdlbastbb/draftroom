# How DraftRoom was built, tool by tool

An honest account for the Cloud9 x JetBrains "Sky's the Limit" Hackathon 2026 bonus prize. It says what was used, and what was not.

## JetBrains Air and Junie

The hackathon's licence codes arrived on 25 December. Both were redeemed on the same JetBrains account: All Products Pack and AI Ultimate. That is what switched Air's AI tasks on; before it, the AI panel answered "No active AI license found for ORG_USER".

With the licence live, Air ran the work on the `air-copy-summary` branch: a task against this repository, on a cloud environment, with Junie on the default model. The task asked for one small feature, deliberately bounded so the output could be reviewed properly: a **Copy summary** button that copies the whole series as plain text for pasting into a team chat, with the formatting in a pure `formatSummary(series)` function so it could be tested.

Junie produced four files and opened pull request [#1](https://github.com/Abdlbastbb/draftroom/pull/1):

- `src/summary.ts`: the formatter, 27 lines, no dependencies.
- `tests/summary.test.ts`: three tests, covering a full series, empty slots, and the fearless and hard-fearless lockout lists.
- `src/main.ts`: the button handler, with a message on success and on failure.
- `index.html`: the button itself.

It installed the locked dependencies, ran the suite and reported 31 tests passing and a clean production build, then pushed the branch and opened the PR without merging it, which is what the task asked for.

## What the review caught

The pull request was not merged as it stood. Reading the diff, the test fixtures used real game names as sample picks. This project's rule, and the reason the board ships no data, is that no game names or artwork appear anywhere in it. The fixtures were rewritten with neutral names, the README gained a line for the new button, the site was rebuilt, and the corrected branch was merged as PR #1.

That is the honest shape of an AI-assisted change: the agent did the code, the human side of the loop still has to read it and catch the thing the agent could not know it was breaking.

## IntelliJ IDEA

IntelliJ IDEA 2025.3 opened the project, indexed the TypeScript sources, and saved the project files committed in `.idea/` as evidence: `modules.xml`, `draftroom.iml`, `misc.xml` and `vcs.xml`. Those files are IDEA's own output, not something written by hand.

The IDE ran on a 1-core, 2 GB Linux box, which cost most of a day. IDEA was killed by the kernel's OOM killer four times before it could flush its project files. What finally worked: a 450 MB heap, the AI promo tab and markdown preview disabled, C2 JIT off, and closing the window the moment the project finished loading so IDEA writes `.idea/` on exit.

## The first version, before the codes arrived

DraftRoom was already submitted on 24 December, before the licence codes landed, and the feature work in that version was written with an AI assistant outside JetBrains, from my specifications. The submission said so plainly at the time. The copy-summary feature described above is the part built with JetBrains Air and Junie, and it is in `main`.

## What I would do differently

Register for the hackathon before starting to build, so the licence codes land in time to use the AI agent for the whole project rather than the last commit. Keep the project small enough for the IDE to open on a weak machine, or do the IDE work on a machine with memory to spare. And run the tests inside the IDE from the start, so the IDE's own test runner is part of the record, not just the terminal's.
