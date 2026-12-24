// Draft rules engine. Pure functions only, so the whole thing is testable
// without a browser.
//
// The board carries no game data of its own: a coach types the name of whatever
// is being banned or picked, and tags its role. Everything this file enforces is
// about the SERIES: the draft order, and which names are already spent.

export type Side = "blue" | "red";
export type ActionType = "ban" | "pick";
export type GameMode = "standard" | "fearless" | "hard-fearless";
export type Role = "Fighter" | "Tank" | "Mage" | "Marksman" | "Assassin" | "Support";

export const ROLES: Role[] = ["Fighter", "Tank", "Mage", "Marksman", "Assassin", "Support"];

export type DraftAction = {
  side: Side;
  type: ActionType;
  label: string | null;
  role: Role | null;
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

// Professional draft order for one game: five bans each, alternating blue
// first, then ten picks in the 1-2-2-2-2-1 pattern.
export const DRAFT_ORDER: { side: Side; type: ActionType }[] = [
  { side: "blue", type: "ban" },
  { side: "red", type: "ban" },
  { side: "blue", type: "ban" },
  { side: "red", type: "ban" },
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
];

export function emptyGame(index: number): Game {
  return {
    index,
    actions: DRAFT_ORDER.map((step) => ({ ...step, label: null, role: null })),
  };
}

export function newSeries(mode: GameMode = "fearless", bestOf: 1 | 3 | 5 = 3): Series {
  return { mode, bestOf, games: [emptyGame(1)] };
}

export function gamesToWin(bestOf: 1 | 3 | 5): number {
  return bestOf === 1 ? 1 : bestOf === 3 ? 2 : 3;
}

function normalise(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

// Names unavailable in a given game because of what happened earlier in the series.
// fearless: names picked in earlier games are gone.
// hard-fearless: names picked or banned in earlier games are gone.
// standard: nothing carries over.
export function lockedFromEarlierGames(series: Series, gameIndex: number): Set<string> {
  const locked = new Set<string>();
  if (series.mode === "standard") return locked;
  for (const game of series.games) {
    if (game.index >= gameIndex) continue;
    for (const action of game.actions) {
      if (!action.label) continue;
      if (action.type === "pick" || series.mode === "hard-fearless") {
        locked.add(normalise(action.label));
      }
    }
  }
  return locked;
}

export function currentGame(series: Series): Game {
  return series.games[series.games.length - 1];
}

export function currentStep(game: Game): { side: Side; type: ActionType } | null {
  const index = game.actions.findIndex((a) => a.label === null);
  if (index === -1) return null;
  return { side: game.actions[index].side, type: game.actions[index].type };
}

export function labelsUsedInGame(game: Game): Set<string> {
  const used = new Set<string>();
  for (const action of game.actions) {
    if (action.label) used.add(normalise(action.label));
  }
  return used;
}

export type Availability = "available" | "taken" | "locked";

export function availability(series: Series, gameIndex: number, label: string): Availability {
  if (!label.trim()) return "available";
  const key = normalise(label);
  const game = series.games.find((g) => g.index === gameIndex);
  if (game && labelsUsedInGame(game).has(key)) return "taken";
  if (lockedFromEarlierGames(series, gameIndex).has(key)) return "locked";
  return "available";
}

export type SlotResult = { series: Series; error: string | null };

// Fill one slot. Refuses a name that is locked by an earlier game or already
// used in this one, and says why.
export function setSlot(
  series: Series,
  gameIndex: number,
  slotIndex: number,
  label: string,
  role: Role | null,
): SlotResult {
  const game = series.games.find((g) => g.index === gameIndex);
  if (!game) return { series, error: "No such game." };
  const action = game.actions[slotIndex];
  if (!action) return { series, error: "No such slot." };

  const cleaned = label.trim();
  if (!cleaned) {
    const actions = game.actions.slice();
    actions[slotIndex] = { ...action, label: null, role: null };
    return { series: { ...series, games: series.games.map((g) => (g.index === gameIndex ? { ...g, actions } : g)) }, error: null };
  }

  const state = availability(series, gameIndex, cleaned);
  if (state === "locked") {
    return { series, error: `"${cleaned}" is already spent earlier in this series.` };
  }
  if (state === "taken" && normalise(action.label || "") !== normalise(cleaned)) {
    return { series, error: `"${cleaned}" is already on this board.` };
  }

  const actions = game.actions.slice();
  actions[slotIndex] = { ...action, label: cleaned, role: action.type === "pick" ? role : null };
  return {
    series: { ...series, games: series.games.map((g) => (g.index === gameIndex ? { ...g, actions } : g)) },
    error: null,
  };
}

export function clearSlot(series: Series, gameIndex: number, slotIndex: number): Series {
  const game = series.games.find((g) => g.index === gameIndex);
  if (!game) return series;
  const actions = game.actions.slice();
  actions[slotIndex] = { ...actions[slotIndex], label: null, role: null };
  return { ...series, games: series.games.map((g) => (g.index === gameIndex ? { ...g, actions } : g)) };
}

export function undoLast(series: Series, gameIndex: number): Series {
  const game = series.games.find((g) => g.index === gameIndex);
  if (!game) return series;
  const slot = [...game.actions].reverse().findIndex((a) => a.label !== null);
  if (slot === -1) return series;
  return clearSlot(series, gameIndex, game.actions.length - 1 - slot);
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

// A deliberately simple, explainable read on a composition, using the roles the
// coach tagged. It is a checklist, not a prediction.
export function readComposition(roles: (Role | null)[]): Composition {
  const comp: Composition = {
    damage: { physical: 0, magic: 0, mixed: 0 },
    frontline: 0,
    engage: 0,
    scaling: 0,
    warnings: [],
  };
  const known = roles.filter(Boolean) as Role[];
  for (const role of known) {
    if (role === "Fighter" || role === "Tank") comp.frontline += 1;
    if (role === "Tank" || role === "Support") comp.engage += 1;
    if (role === "Mage") comp.damage.magic += 1;
    else if (role === "Marksman" || role === "Assassin") comp.damage.physical += 1;
    else comp.damage.mixed += 1;
    if (role === "Mage" || role === "Marksman") comp.scaling += 1;
  }
  if (known.length === 5) {
    if (comp.frontline === 0) comp.warnings.push("No frontline: every fight starts on the back foot.");
    if (comp.damage.magic === 0) comp.warnings.push("All physical damage: one armour stack answers it.");
    if (comp.damage.physical === 0 && comp.damage.mixed === 0) comp.warnings.push("No physical threat to punish squishies.");
    if (comp.engage === 0) comp.warnings.push("No reliable engage: you only fight when the enemy walks in.");
  }
  return comp;
}

export type Tendency = { label: string; count: number };
export type SideTendencies = { bans: Tendency[]; picks: Tendency[] };

function topEntries(counts: Map<string, number>): Tendency[] {
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 3);
}

// What each side has actually done in this series so far. Counts come only from
// the games on this board; nothing is estimated.
export function tendencies(series: Series, uptoGameIndex: number): Record<Side, SideTendencies> {
  const bans: Record<Side, Map<string, number>> = { blue: new Map(), red: new Map() };
  const picks: Record<Side, Map<string, number>> = { blue: new Map(), red: new Map() };
  for (const game of series.games) {
    if (game.index > uptoGameIndex) continue;
    for (const action of game.actions) {
      if (!action.label) continue;
      const key = normalise(action.label);
      const map = action.type === "ban" ? bans[action.side] : picks[action.side];
      map.set(key, (map.get(key) ?? 0) + 1);
    }
  }
  return {
    blue: { bans: topEntries(bans.blue), picks: topEntries(picks.blue) },
    red: { bans: topEntries(bans.red), picks: topEntries(picks.red) },
  };
}

export type ParseResult = { series: Series | null; error: string | null };

// Read a series exported from this tool. Anything that does not match the
// board exactly is refused with a reason instead of half-loaded.
export function parseSeries(raw: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { series: null, error: "That file is not valid JSON." };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { series: null, error: "That file does not contain a series." };
  }
  const obj = data as Partial<Series>;
  const modes: GameMode[] = ["standard", "fearless", "hard-fearless"];
  if (!obj.mode || !modes.includes(obj.mode)) {
    return { series: null, error: "The series mode is missing or not one this tool knows." };
  }
  if (obj.bestOf !== 1 && obj.bestOf !== 3 && obj.bestOf !== 5) {
    return { series: null, error: "Best of must be 1, 3 or 5." };
  }
  if (!Array.isArray(obj.games) || obj.games.length === 0) {
    return { series: null, error: "The series has no games." };
  }
  if (obj.games.length > obj.bestOf) {
    return { series: null, error: "The series has more games than its best-of allows." };
  }
  const games: Game[] = [];
  for (let i = 0; i < obj.games.length; i += 1) {
    const game = obj.games[i] as Partial<Game> | undefined;
    if (!game || !Array.isArray(game.actions) || game.actions.length !== DRAFT_ORDER.length) {
      return { series: null, error: `Game ${i + 1} does not have ${DRAFT_ORDER.length} draft steps.` };
    }
    const actions: DraftAction[] = [];
    for (let j = 0; j < DRAFT_ORDER.length; j += 1) {
      const action = game.actions[j] as Partial<DraftAction> | undefined;
      const expected = DRAFT_ORDER[j];
      if (!action || action.side !== expected.side || action.type !== expected.type) {
        return { series: null, error: `Game ${i + 1}, step ${j + 1} does not follow the draft order.` };
      }
      if (action.label !== null && typeof action.label !== "string") {
        return { series: null, error: `Game ${i + 1}, step ${j + 1} has an invalid name.` };
      }
      if (action.role !== null && !ROLES.includes(action.role as Role)) {
        return { series: null, error: `Game ${i + 1}, step ${j + 1} has an invalid role.` };
      }
      actions.push({
        side: expected.side,
        type: expected.type,
        label: action.label ? action.label.trim() || null : null,
        role: (action.role as Role | null) ?? null,
      });
    }
    games.push({ index: i + 1, actions });
  }
  return { series: { mode: obj.mode, bestOf: obj.bestOf, games }, error: null };
}
