import { describe, expect, it } from "vitest";
import {
  addGame,
  availability,
  currentStep,
  emptyGame,
  lockedFromEarlierGames,
  newSeries,
  readComposition,
  setSlot,
  undoLast,
} from "../src/draft";

function fill(series = newSeries("fearless", 3), names: string[] = []) {
  let s = series;
  names.forEach((name, i) => {
    s = setSlot(s, 1, i, name, null).series;
  });
  return s;
}

describe("draft order", () => {
  it("starts with blue ban and alternates ten bans, five a side", () => {
    const game = newSeries("fearless", 3).games[0];
    expect(game.actions.slice(0, 10).map((a) => `${a.side}-${a.type}`)).toEqual([
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
      "blue-ban",
      "red-ban",
    ]);
    const bans = game.actions.filter((a) => a.type === "ban");
    expect(bans.filter((a) => a.side === "blue").length).toBe(5);
    expect(bans.filter((a) => a.side === "red").length).toBe(5);
  });

  it("runs 1-2-2-2-2-1 picks after bans", () => {
    const game = emptyGame(1);
    expect(game.actions.slice(10).map((a) => a.side)).toEqual([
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

  it("advances the pointer as slots are filled", () => {
    const series = newSeries("fearless", 3);
    expect(currentStep(series.games[0])).toEqual({ side: "blue", type: "ban" });
    const after = setSlot(series, 1, 0, "Alpha", null).series;
    expect(currentStep(after.games[0])).toEqual({ side: "red", type: "ban" });
  });
});

describe("fearless lockouts", () => {
  // six bans then two picks in game 1
  const gameOne = () => {
    const s = fill(newSeries("fearless", 3), ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "B10", "Pick A", "Pick B"]);
    return addGame(s);
  };

  it("locks picked names in the next game of a fearless series", () => {
    const series = gameOne();
    expect(availability(series, 2, "Pick A")).toBe("locked");
    expect(availability(series, 2, "pick b")).toBe("locked");
  });

  it("does not lock names that were only banned, in normal fearless", () => {
    const series = gameOne();
    expect(availability(series, 2, "B1")).toBe("available");
  });

  it("locks banned names too in hard fearless", () => {
    const series = { ...gameOne(), mode: "hard-fearless" as const };
    expect(availability(series, 2, "B1")).toBe("locked");
    expect(lockedFromEarlierGames(series, 2).size).toBe(12);
  });

  it("carries nothing over in a standard series", () => {
    const series = { ...gameOne(), mode: "standard" as const };
    expect(availability(series, 2, "Pick A")).toBe("available");
  });

  it("refuses to place a locked name and says why", () => {
    const series = gameOne();
    const result = setSlot(series, 2, 0, "Pick A", null);
    expect(result.error).toContain("already spent");
    expect(result.series.games[1].actions[0].label).toBeNull();
  });

  it("refuses a duplicate name on the same board", () => {
    let series = newSeries("fearless", 3);
    series = setSlot(series, 1, 0, "Alpha", null).series;
    const result = setSlot(series, 1, 1, "alpha", null);
    expect(result.error).toContain("already on this board");
  });
});

describe("undo and clearing", () => {
  it("clears the last filled slot only", () => {
    let series = fill(newSeries("fearless", 3), ["One", "Two"]);
    series = undoLast(series, 1);
    expect(series.games[0].actions[0].label).toBe("One");
    expect(series.games[0].actions[1].label).toBeNull();
  });

  it("an empty name clears the slot", () => {
    let series = fill(newSeries("fearless", 3), ["One"]);
    series = setSlot(series, 1, 0, "   ", null).series;
    expect(series.games[0].actions[0].label).toBeNull();
  });
});

describe("composition read", () => {
  it("warns when a full composition has no frontline", () => {
    const comp = readComposition(["Mage", "Mage", "Marksman", "Assassin", "Support"]);
    expect(comp.warnings.some((w) => w.includes("frontline"))).toBe(true);
  });

  it("stays quiet on a balanced composition", () => {
    const comp = readComposition(["Tank", "Fighter", "Mage", "Marksman", "Support"]);
    expect(comp.warnings.length).toBe(0);
  });

  it("waits for five tagged picks before warning", () => {
    const comp = readComposition(["Mage", null, null, null, null]);
    expect(comp.warnings.length).toBe(0);
  });
});
