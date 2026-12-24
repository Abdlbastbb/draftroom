import { describe, expect, it } from "vitest";
import { newSeries, parseSeries, setSlot, tendencies } from "../src/draft";

describe("import validation", () => {
  it("round-trips an exported series", () => {
    const series = setSlot(newSeries("fearless", 3), 1, 10, "Alpha", "Mage").series;
    const parsed = parseSeries(JSON.stringify(series));
    expect(parsed.error).toBeNull();
    expect(parsed.series).toEqual(series);
  });

  it("refuses a file that is not JSON", () => {
    expect(parseSeries("not json").error).toBe("That file is not valid JSON.");
  });

  it("refuses a file without a series", () => {
    expect(parseSeries("[]").error).toContain("does not contain a series");
  });

  it("refuses an unknown mode", () => {
    const series = newSeries("fearless", 3) as unknown as Record<string, unknown>;
    series.mode = "chaos";
    expect(parseSeries(JSON.stringify(series)).error).toContain("mode");
  });

  it("refuses a bad best-of", () => {
    const series = newSeries("fearless", 3) as unknown as Record<string, unknown>;
    series.bestOf = 7;
    expect(parseSeries(JSON.stringify(series)).error).toContain("Best of");
  });

  it("refuses a game whose steps do not follow the draft order", () => {
    const series = newSeries("fearless", 3);
    const broken = { ...series, games: [{ index: 1, actions: series.games[0].actions.slice(1) }] };
    expect(parseSeries(JSON.stringify(broken)).error).toContain("draft steps");
  });

  it("refuses an invalid role", () => {
    const series = newSeries("fearless", 3);
    const actions = series.games[0].actions.map((a, i) => (i === 10 ? { ...a, label: "Alpha", role: "Wizard" } : a));
    const broken = { ...series, games: [{ index: 1, actions }] };
    expect(parseSeries(JSON.stringify(broken)).error).toContain("invalid role");
  });
});

describe("opponent tendencies", () => {
  it("counts only the games up to the one asked for", () => {
    let series = newSeries("fearless", 3);
    series = setSlot(series, 1, 0, "Alpha", null).series;
    series = setSlot(series, 1, 1, "Beta", null).series;
    const game2 = { ...series, games: [...series.games, { index: 2, actions: series.games[0].actions.map((a) => ({ ...a, label: null, role: null })) }] };
    const t1 = tendencies(game2, 1);
    expect(t1.blue.bans[0]).toEqual({ label: "alpha", count: 1 });
    expect(t1.red.bans[0]).toEqual({ label: "beta", count: 1 });
    const t2 = tendencies(game2, 2);
    expect(t2.blue.bans.length).toBe(1);
  });

  it("reports nothing when the board is empty", () => {
    const t = tendencies(newSeries("fearless", 3), 1);
    expect(t.blue.bans).toEqual([]);
    expect(t.red.picks).toEqual([]);
  });
});
