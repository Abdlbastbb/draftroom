import { describe, expect, it } from "vitest";
import { addGame, newSeries, setSlot } from "../src/draft";
import { formatSummary } from "../src/summary";

describe("formatSummary", () => {
  it("formats empty slots in draft order", () => {
    expect(formatSummary(newSeries())).toBe([
      "Game 1",
      "Blue bans: -, -, -, -, -",
      "Blue picks: -, -, -, -, -",
      "Red bans: -, -, -, -, -",
      "Red picks: -, -, -, -, -",
      "Spent earlier in this series: none",
    ].join("\n"));
  });

  it("preserves names, lists every game, and sorts earlier fearless picks", () => {
    let series = newSeries();
    series = setSlot(series, 1, 0, "Banned", null).series;
    series = setSlot(series, 1, 10, "Marble", null).series;
    series = setSlot(series, 1, 11, "Nimbus", null).series;
    series = addGame(series);
    series = setSlot(series, 2, 1, "Current", null).series;
    const result = formatSummary(series);
    expect(result).toContain("Blue bans: Banned, -, -, -, -\nBlue picks: Marble, -, -, -, -\nRed bans: -, -, -, -, -\nRed picks: Nimbus, -, -, -, -");
    expect(result).toContain("Game 2\nBlue bans: -, -, -, -, -\nBlue picks: -, -, -, -, -\nRed bans: Current, -, -, -, -");
    expect(result.endsWith("Spent earlier in this series: Marble, Nimbus")).toBe(true);
  });

  it("respects standard and hard-fearless lockout rules", () => {
    let series = newSeries("hard-fearless");
    series = setSlot(series, 1, 0, "Ban Name", null).series;
    series = setSlot(series, 1, 10, "Pick Name", null).series;
    series = addGame(series);
    expect(formatSummary(series)).toContain("Spent earlier in this series: Ban Name, Pick Name");
    expect(formatSummary({ ...series, mode: "standard" })).toContain("Spent earlier in this series: none");
  });
});