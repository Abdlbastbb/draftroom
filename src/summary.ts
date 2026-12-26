import { lockedFromEarlierGames, type Series } from "./draft";

export function formatSummary(series: Series): string {
  const lines: string[] = [];
  for (const game of series.games) {
    lines.push(`Game ${game.index}`);
    for (const [side, type] of [["blue", "ban"], ["blue", "pick"], ["red", "ban"], ["red", "pick"]] as const) {
      const names = game.actions.filter((action) => action.side === side && action.type === type)
        .map((action) => action.label || "-");
      lines.push(`${side === "blue" ? "Blue" : "Red"} ${type === "ban" ? "bans" : "picks"}: ${names.join(", ")}`);
    }
  }

  const currentIndex = series.games[series.games.length - 1]?.index ?? 0;
  const locked = lockedFromEarlierGames(series, currentIndex);
  const names = new Map<string, string>();
  for (const game of series.games) {
    if (game.index >= currentIndex) continue;
    for (const action of game.actions) {
      if (!action.label || (action.type !== "pick" && series.mode !== "hard-fearless")) continue;
      const key = action.label.trim().toLowerCase().replace(/\s+/g, " ");
      if (locked.has(key) && !names.has(key)) names.set(key, action.label);
    }
  }
  lines.push(`Spent earlier in this series: ${[...names.values()].sort().join(", ") || "none"}`);
  return lines.join("\n");
}