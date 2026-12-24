import { describe, expect, it } from "vitest";
import {
  applyChampion,
  availability,
  currentStep,
  emptyGame,
  lockedFromEarlierGames,
  newSeries,
  readComposition,
  undoLast,
} from "../src/draft";

describe("draft order", () => {
  it("starts with blue ban and alternates six bans", () => {
    const series = newSeries("fearless", 3);
    const game = series.games[0];
    expect(game.actions.slice(0, 6).map((a) => `${a.side}-${a.type}`)).toEqual([
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
    ]);
  });

  it("runs 1-2-2-2-2-1 picks after bans", () => {
    const game = emptyGame(1);
    const picks = game.actions.slice(6).map((a) => a.side);
    expect(picks).toEqual([
      "blue",
      "red",
      "red",
      "blue",
      "blue",
      "red",
      "red",
      "blue",
      "blue",
      "red",
      "red",
      "blue",
      "blue",
      "red",
    ]);
  });

  it("advances the pointer as champions are applied", () => {
    const series = newSeries("fearless", 3);
    expect(currentStep(series.games[0])).toEqual({ side: "blue", type: "ban" });
    const after = applyChampion(series, 1, 1);
    expect(currentStep(after.games[0])).toEqual({ side: "red", type: "ban" });
  });
});

describe("fearless lockouts", () => {
  function seriesWithGameOne() {
    let series = newSeries("fearless", 3);
    // blue bans 1, red bans 2, blue bans 3, red bans 4, blue bans 5, red bans 6
    for (const champ of [1, 2, 3, 4, 5, 6]) series = applyChampion(series, 1, champ);
    // blue picks 10, red picks 11
    series = applyChampion(series, 1, 10);
    series = applyChampion(series, 1, 11);
    series = { ...series, games: [...series.games, emptyGame(2)] };
    return series;
  }

  it("locks picked champions in the next game of a fearless series", () => {
    const series = seriesWithGameOne();
    expect(availability(series, 2, 10)).toBe("locked");
    expect(availability(series, 2, 11)).toBe("locked");
  });

  it("does not lock champions that were only banned, in normal fearless", () => {
    const series = seriesWithGameOne();
    expect(availability(series, 2, 1)).toBe("available");
  });

  it("locks banned champions too in hard fearless", () => {
    const series = { ...seriesWithGameOne(), mode: "hard-fearless" as const };
    expect(availability(series, 2, 1)).toBe("locked");
    expect(lockedFromEarlierGames(series, 2).size).toBe(8);
  });

  it("carries nothing over in a standard series", () => {
    const series = { ...seriesWithGameOne(), mode: "standard" as const };
    expect(availability(series, 2, 10)).toBe("available");
  });

  it("refuses to place a locked champion", () => {
    const series = seriesWithGameOne();
    const after = applyChampion(series, 2, 10);
    expect(after.games[1].actions[0].championId).toBeNull();
  });
});

describe("undo", () => {
  it("clears the last filled slot only", () => {
    let series = newSeries("fearless", 3);
    series = applyChampion(series, 1, 7);
    series = applyChampion(series, 1, 8);
    series = undoLast(series, 1);
    expect(series.games[0].actions[0].championId).toBe(7);
    expect(series.games[0].actions[1].championId).toBeNull();
  });
});

describe("composition read", () => {
  it("warns when a full composition has no frontline", () => {
    const comp = readComposition([
      { tags: ["Mage"] },
      { tags: ["Mage"] },
      { tags: ["Marksman"] },
      { tags: ["Assassin"] },
      { tags: ["Support"] },
    ]);
    expect(comp.warnings.some((w) => w.includes("frontline"))).toBe(true);
  });

  it("stays quiet on a balanced composition", () => {
    const comp = readComposition([
      { tags: ["Tank"] },
      { tags: ["Fighter"] },
      { tags: ["Mage"] },
      { tags: ["Marksman"] },
      { tags: ["Support"] },
    ]);
    expect(comp.warnings.length).toBe(0);
  });
});
