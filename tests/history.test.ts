import { describe, expect, it } from "vitest";
import { canRedo, canUndo, commit, initHistory, redo, undo } from "../src/history";
import { addGame, newSeries, setSlot } from "../src/draft";

function firstPick(series: ReturnType<typeof newSeries>, label: string) {
  return setSlot(series, 1, 0, label, null).series;
}

describe("undo and redo", () => {
  it("starts with nothing to undo or redo", () => {
    const history = initHistory(newSeries("fearless", 3));
    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
  });

  it("undo restores the board before the last change", () => {
    const start = newSeries("fearless", 3);
    const after = commit(initHistory(start), firstPick(start, "Alpha"));
    expect(canUndo(after)).toBe(true);
    const back = undo(after);
    expect(back.present).toEqual(start);
    expect(canRedo(back)).toBe(true);
  });

  it("redo puts the change back", () => {
    const start = newSeries("fearless", 3);
    const after = commit(initHistory(start), firstPick(start, "Alpha"));
    const again = redo(undo(after));
    expect(again.present).toEqual(after.present);
    expect(canRedo(again)).toBe(false);
  });

  it("a new change clears the redo stack", () => {
    const start = newSeries("fearless", 3);
    const after = commit(initHistory(start), firstPick(start, "Alpha"));
    const back = undo(after);
    const branched = commit(back, firstPick(back.present, "Beta"));
    expect(canRedo(branched)).toBe(false);
    expect(branched.present.games[0].actions[0].label).toBe("Beta");
  });

  it("undo after adding a game restores fearless lockouts from the earlier game", () => {
    let series = newSeries("fearless", 3);
    series = setSlot(series, 1, 10, "Alpha", "Mage").series;
    const withSecondGame = addGame(series);
    const history = commit(initHistory(series), withSecondGame);
    expect(history.present.games.length).toBe(2);
    const refused = setSlot(history.present, 2, 0, "Alpha", null);
    expect(refused.error).toContain("already spent");
    const back = undo(history);
    expect(back.present.games.length).toBe(1);
    const forward = redo(back);
    expect(forward.present.games.length).toBe(2);
    expect(setSlot(forward.present, 2, 0, "Alpha", null).error).toContain("already spent");
  });
});
