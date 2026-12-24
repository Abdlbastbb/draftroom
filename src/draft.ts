// Draft rules engine. Pure functions only, so the whole thing is testable
// without a browser. Fearless Draft is the reason this exists: in a series,
// champions already used are gone for the rest of the series, and coaches keep
// that on paper today.

export type Side = "blue" | "red";
export type ActionType = "ban" | "pick";
export type GameMode = "standard" | "fearless" | "hard-fearless";

export type DraftAction = {
  side: Side;
  type: ActionType;
  championId: number | null;
};

export type Game = {
  index: number;
  actions: DraftAction[];
};

export type Series = {
  mode: GameMode;
  bestOf: 1 | 3 | 5;
  games: Game[];
};

// Professional draft order for one game: 6 bans alternating, then
// 1-2-2-2-2-1 picks, blue side first.
export const DRAFT_ORDER: { side: Side; type: ActionType }[] = [
  { side: "blue", type: "ban" },
  { side: "red", type: "ban" },
  { side: "blue", type: "ban" },
  { side: "red", type: "ban" },
  { side: "blue", type: "ban" },
  { side: "red", type: "ban" },
  { side: "blue", type: "pick" },
  { side: "red", type: "pick" },
  { side: "red", type: "pick" },
  { side: "blue", type: "pick" },
  { side: "blue", type: "pick" },
  { side: "red", type: "pick" },
  { side: "red", type: "pick" },
  { side: "blue", type: "pick" },
  { side: "blue", type: "pick" },
  { side: "red", type: "pick" },
  { side: "red", type: "pick" },
  { side: "blue", type: "pick" },
  { side: "blue", type: "pick" },
  { side: "red", type: "pick" },
];

export function emptyGame(index: number): Game {
  return {
    index,
    actions: DRAFT_ORDER.map((step) => ({ ...step, championId: null })),
  };
}

export function newSeries(mode: GameMode = "fearless", bestOf: 1 | 3 | 5 = 3): Series {
  return { mode, bestOf, games: [emptyGame(1)] };
}

export function gamesToWin(bestOf: 1 | 3 | 5): number {
  return bestOf === 1 ? 1 : bestOf === 3 ? 2 : 3;
}

// Champions unavailable in a given game because of what happened earlier in the series.
// fearless: champions picked in earlier games are gone.
// hard-fearless: champions picked or banned in earlier games are gone.
// standard: nothing carries over.
export function lockedFromEarlierGames(series: Series, gameIndex: number): Set<number> {
  const locked = new Set<number>();
  if (series.mode === "standard") return locked;
  for (const game of series.games) {
    if (game.index >= gameIndex) continue;
    for (const action of game.actions) {
      if (action.championId === null) continue;
      if (action.type === "pick" || series.mode === "hard-fearless") {
        locked.add(action.championId);
      }
    }
  }
  return locked;
}

export function currentGame(series: Series): Game {
  return series.games[series.games.length - 1];
}

export function currentStep(game: Game): { side: Side; type: ActionType } | null {
  const index = game.actions.findIndex((a) => a.championId === null);
  if (index === -1) return null;
  return { side: game.actions[index].side, type: game.actions[index].type };
}

export function championsUsedInGame(game: Game): Set<number> {
  const used = new Set<number>();
  for (const action of game.actions) {
    if (action.championId !== null) used.add(action.championId);
  }
  return used;
}

export type Availability = "available" | "taken" | "locked";

export function availability(series: Series, gameIndex: number, championId: number): Availability {
  const game = series.games.find((g) => g.index === gameIndex);
  if (game && championsUsedInGame(game).has(championId)) return "taken";
  if (lockedFromEarlierGames(series, gameIndex).has(championId)) return "locked";
  return "available";
}

export function canPick(series: Series, gameIndex: number, championId: number): boolean {
  const game = series.games.find((g) => g.index === gameIndex);
  if (!game) return false;
  if (currentStep(game) === null) return false;
  return availability(series, gameIndex, championId) === "available";
}

// Apply a champion to the next open slot. Returns a new series; never mutates.
export function applyChampion(series: Series, gameIndex: number, championId: number): Series {
  if (!canPick(series, gameIndex, championId)) return series;
  return {
    ...series,
    games: series.games.map((game) => {
      if (game.index !== gameIndex) return game;
      const slot = game.actions.findIndex((a) => a.championId === null);
      const actions = game.actions.slice();
      actions[slot] = { ...actions[slot], championId };
      return { ...game, actions };
    }),
  };
}

export function undoLast(series: Series, gameIndex: number): Series {
  return {
    ...series,
    games: series.games.map((game) => {
      if (game.index !== gameIndex) return game;
      const actions = game.actions.slice();
      for (let i = actions.length - 1; i >= 0; i -= 1) {
        if (actions[i].championId !== null) {
          actions[i] = { ...actions[i], championId: null };
          break;
        }
      }
      return { ...game, actions };
    }),
  };
}

export function addGame(series: Series): Series {
  if (series.games.length >= series.bestOf) return series;
  return { ...series, games: [...series.games, emptyGame(series.games.length + 1)] };
}

export type Composition = {
  damage: { physical: number; magic: number; mixed: number };
  frontline: number;
  engage: number;
  scaling: number;
  warnings: string[];
};

// A deliberately simple, explainable read on a composition. It is a coach's
// checklist, not a prediction: it counts roles and tags and says what is missing.
export function readComposition(
  picks: { tags: string[] }[],
): Composition {
  const comp: Composition = {
    damage: { physical: 0, magic: 0, mixed: 0 },
    frontline: 0,
    engage: 0,
    scaling: 0,
    warnings: [],
  };
  for (const pick of picks) {
    const tags = pick.tags.map((t) => t.toLowerCase());
    if (tags.includes("fighter") || tags.includes("tank")) comp.frontline += 1;
    if (tags.includes("tank") || tags.includes("support")) comp.engage += 1;
    if (tags.includes("mage")) comp.damage.magic += 1;
    else if (tags.includes("marksman") || tags.includes("assassin")) comp.damage.physical += 1;
    else comp.damage.mixed += 1;
    if (tags.includes("mage") || tags.includes("marksman")) comp.scaling += 1;
  }
  if (picks.length === 5) {
    if (comp.frontline === 0) comp.warnings.push("No frontline: every fight starts on the back foot.");
    if (comp.damage.magic === 0) comp.warnings.push("All physical damage: one armour stack answers it.");
    if (comp.damage.physical === 0 && comp.damage.mixed === 0) comp.warnings.push("No physical threat to punish squishies.");
    if (comp.engage === 0) comp.warnings.push("No reliable engage: you only fight when the enemy walks in.");
  }
  return comp;
}
