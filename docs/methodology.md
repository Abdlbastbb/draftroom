# Methodology

## The problem

Cloud9's Category 2 asks for a tool that removes spreadsheet chaos from a
League of Legends coach's pre-match preparation and handles the draft. The part
that breaks first is Fearless Draft: once a champion is picked in game 1, it is
gone for the rest of the series. A coach planning game 3 has to hold three games
of champion usage in their head while the clock runs.

## The approach

Treat the **series**, not the game, as the unit of state.

`src/draft.ts` models a series as a value: a mode (standard, fearless, hard
fearless), a best-of length, and a list of games, each a list of twenty slots
whose side and action type come from the professional draft order. Everything
else is a pure function over that value:

- `lockedFromEarlierGames` walks the earlier games and returns the champions the
  current game may not touch. In fearless, picks lock. In hard fearless, bans
  lock too. In standard, nothing locks.
- `availability` answers, for one champion, whether it is available, already
  taken in this game, or locked by an earlier game.
- `applyChampion` refuses anything `canPick` rejects, so the lockouts cannot be
  bypassed by clicking quickly.
- `readComposition` counts frontline, engage, physical and magic damage across
  the picks and states what is missing.

Because the rules are pure functions, the invariants that matter to a coach are
covered by tests rather than by clicking: draft order, lockout behaviour in all
three modes, refusal to place a locked champion, undo, and the composition
warnings. `npm test` runs them.

## The board

`src/main.ts` renders from that value and dispatches every click back into one
of the pure functions. There is no other state: no hidden selection, no
server, no account. That is deliberate. A coach at a desk between games needs
the board to be instant and to survive a refresh, so the series is persisted to
`localStorage` and can be exported as JSON for the team document.

## Champion data

The roster is generated from Riot's public Data Dragon CDN by
`scripts/gen-champs.mjs`, so it is the live patch (16.24.1, 173 champions) with
Riot's own role tags rather than a hand-typed list. That keeps the tool correct
after a patch without anyone editing data by hand.

## What is honest about it

- No win-rate predictions and no invented counters. The composition read counts
  what is in the draft and says what is missing; it does not pretend to know
  which team wins.
- No match data is scraped. Nothing here needs a Riot API key, an account, or a
  login, which also means a judge can open the link and use it immediately.

## Tooling

JetBrains tools used, and what each did:

- **JetBrains Air** - the environment the project was developed in: project
  setup, file edits, and the agent sessions that produced the draft engine and
  the board.
- **WebStorm** - used for review of the TypeScript: inspections on
  `src/draft.ts` and `src/main.ts`, and running the test suite from the IDE.

Evidence (screenshots and inspection output) is in `docs/` alongside this file.
