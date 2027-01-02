# DraftRoom

A draft room for esports coaches, built around the one thing a Fearless Draft
series makes hard to hold in your head: **names used earlier in the series are
gone.**

In a fearless series a name picked in game 1 cannot be picked again in game 2 or
3. In hard fearless, names that were only banned are gone too. Coaches track this
on paper or in a spreadsheet mid-series, and mistakes cost a draft.

DraftRoom keeps the series state, enforces the lockouts, and reads each
composition as it forms. The coach types the names; the tool ships no game data,
no names, no artwork and no icons.

## What it does

- **Series state.** Bo1, Bo3 or Bo5. Every game keeps its own board.
- **Fearless lockouts.** Names picked in an earlier game are refused in later
  games in fearless mode; picked and banned names are refused in hard fearless.
  Standard mode carries nothing over. The refusal is enforced in the rules
  engine, not just shown as a warning.
- **The professional draft order.** Six alternating bans, then picks in the
  1-2-2-2-2-1 pattern, with the live turn shown on the board.
- **Composition read.** Each pick can be tagged with a role. Once five picks are
  tagged, the board says what the composition is missing: no frontline, all
  physical damage, no engage.
- **Spent list.** Every name already spent earlier in the series, in one place,
  so the coach can see what is left.
- **Undo and redo.** Ctrl/Cmd+Z takes back a mistyped name, Ctrl/Cmd+Shift+Z puts
  it back, and the whole board is restored, fearless lockouts included.
- **Import.** Load a series JSON exported from this tool. A file that does not
  match the board is refused with the reason, not half-loaded.
- **Tendencies.** Each side's most-banned and most-picked names across the games
  played so far, counted only from this series.
- **Copy summary.** One button copies the whole series as plain text, game by game, with the spent names listed at the end, so it can be pasted straight into a team chat.
- **Export.** The whole series as JSON, so it can go into a team document.

## Run it

```bash
npm install
npm test        # 14 unit tests over the draft rules
npm run dev     # http://localhost:5173
npm run build
```

## How it is built

- `src/draft.ts` is the rules engine: pure functions over a `Series` value, no
  DOM, no globals. Draft order, lockouts, availability, set, clear, undo, add
  game, and the composition read all live there and are covered by tests.
- `src/main.ts` is the board: it renders from the series value, dispatches every
  change into one of those pure functions, and persists to `localStorage`.
- No backend, no account, no tracking, and no bundled game data. It is a static
  site.

## Why fearless

Fearless Draft changes how a series is prepared: a coach has to plan three games
at once, hold the names already spent, and know which of their comfort picks they
can still afford to use. Most draft tools treat each game as a standalone board.
This one treats the series as the unit.

## Notice

DraftRoom isn't endorsed by Riot Games and doesn't reflect the views or opinions
of Riot Games or anyone officially involved in producing or managing Riot Games
properties.

## Licence

MIT — Copyright (c) 2026 Abdelbast Bouargoub. See [LICENSE](LICENSE).
