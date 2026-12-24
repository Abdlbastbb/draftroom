import roster from "./data/champions.json";
import {
  addGame,
  applyChampion,
  availability,
  currentGame,
  currentStep,
  lockedFromEarlierGames,
  newSeries,
  readComposition,
  undoLast,
  type GameMode,
  type Series,
} from "./draft";

type Champion = { id: number; key: string; name: string; tags: string[] };
const champions = roster.champions as Champion[];
const byId = new Map(champions.map((c) => [c.id, c]));

type State = { series: Series; gameIndex: number; search: string; role: string };
const KEY = "draftroom.series.v1";

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { series: Series; gameIndex: number };
      if (parsed.series?.games?.length) return { ...parsed, search: "", role: "All" };
    }
  } catch {
    /* ignore */
  }
  return { series: newSeries("fearless", 3), gameIndex: 1, search: "", role: "All" };
}

let state: State = load();

function save() {
  localStorage.setItem(KEY, JSON.stringify({ series: state.series, gameIndex: state.gameIndex }));
}

const $ = (id: string) => document.getElementById(id)!;

function championChip(id: number | null, kind: "ban" | "pick"): string {
  if (id === null) return `<div class="slot ${kind} empty"></div>`;
  const champ = byId.get(id);
  const name = champ ? champ.name : `#${id}`;
  const tags = champ ? champ.tags.join(" ") : "";
  return `<div class="slot ${kind} filled" title="${name} (${tags})"><span>${name}</span></div>`;
}

function render() {
  const series = state.series;
  const game = currentGame(series);
  const step = currentStep(game);

  $("games").innerHTML = series.games
    .map(
      (g) =>
        `<button class="game ${g.index === state.gameIndex ? "active" : ""}" data-game="${g.index}">Game ${g.index}</button>`,
    )
    .join("") +
    (series.games.length < series.bestOf
      ? `<button class="game add" data-add="1">+ Game ${series.games.length + 1}</button>`
      : "");

  const sideActions = (side: "blue" | "red") => {
    const bans = game.actions.filter((a) => a.side === side && a.type === "ban");
    const picks = game.actions.filter((a) => a.side === side && a.type === "pick");
    return `<h3>${side === "blue" ? "Blue side" : "Red side"}</h3>
      <div class="row">${bans.map((b) => championChip(b.championId, "ban")).join("")}</div>
      <div class="row">${picks.map((p) => championChip(p.championId, "pick")).join("")}</div>`;
  };

  $("blue").innerHTML = sideActions("blue");
  $("red").innerHTML = sideActions("red");
  $("step").innerHTML = step
    ? `<div class="turn">${step.side.toUpperCase()}<strong>${step.type}</strong></div>
       <button id="undo" class="ghost">Undo</button>`
    : `<div class="turn done">Draft complete</div><button id="undo" class="ghost">Undo</button>`;

  const readSide = (side: "blue" | "red") => {
    const picks = game.actions
      .filter((a) => a.side === side && a.type === "pick" && a.championId !== null)
      .map((a) => byId.get(a.championId!))
      .filter(Boolean) as Champion[];
    const read = readComposition(picks);
    const names = picks.map((p) => p.name).join(", ") || "no picks yet";
    return `<h4>${side === "blue" ? "Blue" : "Red"} read</h4>
      <p class="picks">${names}</p>
      <p class="counts">frontline ${read.frontline} · engage ${read.engage} · physical ${read.damage.physical} · magic ${read.damage.magic}</p>
      ${read.warnings.map((w) => `<p class="warn">${w}</p>`).join("")}`;
  };
  $("blueRead").innerHTML = readSide("blue");
  $("redRead").innerHTML = readSide("red");

  const locked = lockedFromEarlierGames(series, state.gameIndex);
  const used = new Set(
    game.actions.filter((a) => a.championId !== null).map((a) => a.championId as number),
  );
  const q = state.search.trim().toLowerCase();
  const pool = champions.filter((c) => {
    if (state.role !== "All" && !c.tags.includes(state.role)) return false;
    if (!q) return true;
    return c.name.toLowerCase().includes(q);
  });

  $("champs").innerHTML = pool
    .map((c) => {
      const av = availability(series, state.gameIndex, c.id);
      const cls = av === "available" ? "" : av;
      const badge = av === "locked" ? `<em>locked</em>` : av === "taken" ? `<em>used</em>` : "";
      return `<button class="champ ${cls}" data-champ="${c.id}" ${av === "available" ? "" : "disabled"}>
        <strong>${c.name}</strong><small>${c.tags.join(" / ")}</small>${badge}</button>`;
    })
    .join("");

  ($("mode") as HTMLSelectElement).value = series.mode;
  ($("bestof") as HTMLSelectElement).value = String(series.bestOf);
  save();
}

document.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const champBtn = target.closest("[data-champ]") as HTMLElement | null;
  if (champBtn) {
    state.series = applyChampion(state.series, state.gameIndex, Number(champBtn.dataset.champ));
    render();
    return;
  }
  const gameBtn = target.closest("[data-game]") as HTMLElement | null;
  if (gameBtn) {
    state.gameIndex = Number(gameBtn.dataset.game);
    render();
    return;
  }
  if (target.closest("[data-add]")) {
    state.series = addGame(state.series);
    state.gameIndex = state.series.games.length;
    render();
    return;
  }
  if (target.id === "undo") {
    state.series = undoLast(state.series, state.gameIndex);
    render();
    return;
  }
  if (target.id === "reset") {
    state = { series: newSeries("fearless", 3), gameIndex: 1, search: "", role: "All" };
    render();
    return;
  }
  if (target.id === "export") {
    const blob = new Blob([JSON.stringify(state.series, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "draftroom-series.json";
    a.click();
  }
});

$("mode").addEventListener("change", (e) => {
  const mode = (e.target as HTMLSelectElement).value as GameMode;
  state.series = { ...state.series, mode };
  render();
});

$("bestof").addEventListener("change", (e) => {
  const bestOf = Number((e.target as HTMLSelectElement).value) as 1 | 3 | 5;
  const series = { ...state.series, bestOf };
  state.series = { ...series, games: series.games.slice(0, bestOf) };
  if (state.gameIndex > state.series.games.length) state.gameIndex = state.series.games.length;
  render();
});

$("search").addEventListener("input", (e) => {
  state.search = (e.target as HTMLInputElement).value;
  render();
});

$("role").addEventListener("change", (e) => {
  state.role = (e.target as HTMLSelectElement).value;
  render();
});

render();
