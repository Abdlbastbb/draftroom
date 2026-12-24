# Methodology

## The problem

Category 2 asks for a tool that removes spreadsheet chaos from a coach's
pre-match preparation and handles the draft. The part that breaks first is
Fearless Draft: once a name is picked in game 1, it is gone for the rest of the
series. A coach planning game 3 has to hold three games of usage in their head
while the clock runs.

## The approach

Treat the **series**, not the game, as the unit of state.

`src/draft.ts` models a series as a value: a mode (standard, fearless, hard
fearless), a best-of length, and a list of games, each a list of twenty slots
whose side and action type come from the professional draft order. Everything
else is a pure function over that value:

- `lockedFromEarlierGames` walks the earlier games and returns the names the
  current game may not touch. In fearless, picks lock. In hard fearless, bans
  lock too. In standard, nothing locks.
- `availability` answers, for one name, whether it is available, already on this
  board, or locked by an earlier game. Matching is case- and space-insensitive,
  so "Pick A" and "pick a" are the same entry.
- `setSlot` refuses anything `availability` rejects and returns the reason, so a
  lockout cannot be bypassed by typing quickly.
- `readComposition` counts frontline, engage, physical and magic damage across
  the roles the coach tagged and states what is missing.

Because the rules are pure functions, the invariants that matter to a coach are
covered by tests rather than by clicking: draft order, lockout behaviour in all
three modes, refusal of a locked name, refusal of a duplicate, undo, and the
composition warnings. `npm test` runs them.

## The board

`src/main.ts` renders from that value and dispatches every change back into one
of the pure functions. There is no other state: no hidden selection, no server,
no account. A coach between games needs the board to be instant and to survive a
refresh, so the series is persisted to `localStorage` and can be exported as JSON
for the team document.

## Why the coach types the names

The board ships no game data at all: no names, no artwork, no icons, no roster.
The coach types whatever is being banned or picked, and tags each pick with one
of six generic role words. That keeps the tool free of third-party game assets
and keeps it correct after any patch, because there is no data set to update.
The lockouts, the order and the composition read all work on what the coach
enters.

## What is honest about it

- No win-rate predictions and no invented counters. The composition read counts
  what is in the draft and says what is missing; it does not pretend to know
  which team wins.
- No match data is scraped. Nothing here needs an API key, an account or a
  login, which also means a judge can open the link and use it immediately.

## Tooling

JetBrains tools used, and what each did:

- **JetBrains Air** - the environment the project was developed in: project
  setup, file edits, and the agent sessions that produced the draft engine and
  the board.
- **WebStorm** - TypeScript review: inspections on `src/draft.ts` and
  `src/main.ts`, and running the test suite from the IDE.

Evidence (screenshots and inspection output) sits in `docs/`.
