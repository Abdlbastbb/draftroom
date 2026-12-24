# DraftRoom

A draft room for League of Legends coaches, built around the one thing a
Fearless Draft series makes hard to hold in your head: **champions used earlier
in the series are gone.**

In a fearless series a champion picked in game 1 cannot be picked again in game
2 or 3. In hard fearless, champions that were only banned are gone too. Coaches
track this on paper or in a spreadsheet mid-series, and mistakes cost a draft.

DraftRoom keeps the series state, enforces the lockouts, and reads each
composition as it forms.

## What it does

- **Series state.** Bo1, Bo3 or Bo5. Every game keeps its own board.
- **Fearless lockouts.** Picked champions lock out of later games in fearless
  mode; picked and banned champions lock out in hard fearless. Standard mode
  carries nothing over.
- **The professional draft order.** Six alternating bans, then picks in the
  1-2-2-2-2-1 pattern, with the live turn shown on the board.
- **Composition read.** Counts frontline, engage, physical and magic damage as
  picks land, and says plainly what is missing: no frontline, all physical
  damage, no engage.
- **Champion pool.** Searchable, filterable by role, with locked and used
  champions dimmed and disabled.
- **Export.** The whole series as JSON, so it can go into a team document.

## Run it

```bash
npm install
npm test        # 11 unit tests over the draft rules
npm run dev     # http://localhost:5173
npm run build
```

## How it is built

- `src/draft.ts` is the rules engine: pure functions over a `Series` value, no
  DOM, no globals. Draft order, lockouts, availability, apply, undo, add game,
  and the composition read all live there and are covered by tests.
- `src/main.ts` is the board: it renders from the series value, dispatches every
  click into one of those pure functions, and persists to `localStorage`.
- `src/data/champions.json` is generated from Riot's public Data Dragon CDN by
  `npm run champs`, so the roster is always the live patch (currently 16.24.1,
  173 champions) instead of a list typed from memory.
- No backend, no account, no tracking. It is a static site.

## Why fearless

Fearless Draft changes how a series is prepared: a coach has to plan three games
at once, hold the champions already spent, and know which of their comfort
picks they can still afford to use. Most draft tools treat each game as a
standalone board. This one treats the series as the unit.

## Attribution

League of Legends and Riot Games are trademarks of Riot Games, Inc. DraftRoom
is not endorsed by Riot Games and does not reflect the views of Riot Games.
Champion data comes from Riot's public Data Dragon CDN.

Built with JetBrains Air.
