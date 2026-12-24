import {
  ROLES,
  addGame,
  clearSlot,
  currentGame,
  currentStep,
  lockedFromEarlierGames,
  newSeries,
  readComposition,
  setSlot,
  undoLast,
  type GameMode,
  type Role,
  type Series,
} from "./draft";

type State = { series: Series; gameIndex: number; message: string };
const KEY = "draftroom.series.v2";

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { series: Series; gameIndex: number };
      if (parsed.series?.games?.length) return { ...parsed, message: "" };
    }
  } catch {
    /* ignore */
  }
  return { series: newSeries("fearless", 3), gameIndex: 1, message: "" };
}

let state: State = load();
const $ = (id: string) => document.getElementById(id)!;

function save() {
  localStorage.setItem(KEY, JSON.stringify({ series: state.series, gameIndex: state.gameIndex }));
}

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function slotInput(actionIndex: number, type: "ban" | "pick", value: string | null, role: Role | null, number: number) {
  const placeholder = `${type === "ban" ? "Ban" : "Pick"} ${number}`;
  const roleSelect =
    type === "pick"
      ? `<select class="role" data-role="${actionIndex}">
           <option value="">role</option>
           ${ROLES.map((r) => `<option value="${r}" ${role === r ? "selected" : ""}>${r}</option>`).join("")}
         </select>`
      : "";
  return `<div class="slot ${type}">
      <input class="slot-input" data-slot="${actionIndex}" value="${value ? escapeAttr(value) : ""}" placeholder="${placeholder}" />
      ${roleSelect}
    </div>`;
}

function render() {
  const series = state.series;
  const game = currentGame(series);
  const step = currentStep(game);

  $("games").innerHTML =
    series.games
      .map((g) => `<button class="game ${g.index === state.gameIndex ? "active" : ""}" data-game="${g.index}">Game ${g.index}</button>`)
      .join("") +
    (series.games.length < series.bestOf ? `<button class="game add" data-add="1">+ Game ${series.games.length + 1}</button>` : "");

  const sideHtml = (side: "blue" | "red") => {
    const bans = game.actions.map((a, i) => ({ a, i })).filter(({ a }) => a.side === side && a.type === "ban");
    const picks = game.actions.map((a, i) => ({ a, i })).filter(({ a }) => a.side === side && a.type === "pick");
    return `<h3>${side === "blue" ? "Blue side" : "Red side"}</h3>
      <div class="row">${bans.map(({ a, i }, n) => slotInput(i, "ban", a.label, a.role, n + 1)).join("")}</div>
      <div class="row">${picks.map(({ a, i }, n) => slotInput(i, "pick", a.label, a.role, n + 1)).join("")}</div>`;
  };

  $("blue").innerHTML = sideHtml("blue");
  $("red").innerHTML = sideHtml("red");
  $("step").innerHTML = step
    ? `<div class="turn">${step.side.toUpperCase()}<strong>${step.type}</strong></div><button id="undo" class="ghost">Undo</button>`
    : `<div class="turn done">Draft complete</div><button id="undo" class="ghost">Undo</button>`;

  const readSide = (side: "blue" | "red") => {
    const picks = game.actions.filter((a) => a.side === side && a.type === "pick");
    const read = readComposition(picks.map((p) => p.role));
    const names = picks.map((p) => p.label).filter(Boolean).join(", ") || "no picks yet";
    return `<h4>${side === "blue" ? "Blue" : "Red"} read</h4>
      <p class="picks">${names}</p>
      <p class="counts">frontline ${read.frontline} · engage ${read.engage} · physical ${read.damage.physical} · magic ${read.damage.magic}</p>
      ${read.warnings.map((w) => `<p class="warn">${w}</p>`).join("")}`;
  };
  $("blueRead").innerHTML = readSide("blue");
  $("redRead").innerHTML = readSide("red");

  const locked = [...lockedFromEarlierGames(series, state.gameIndex)].sort();
  $("locked").innerHTML = locked.length
    ? `<h4>Spent earlier in this series</h4><p class="locked-list">${locked.map((n) => `<span>${n}</span>`).join("")}</p>`
    : `<h4>Spent earlier in this series</h4><p class="hint">Nothing yet. A name used in an earlier game will be refused here.</p>`;

  $("message").textContent = state.message;
  ($("mode") as HTMLSelectElement).value = series.mode;
  ($("bestof") as HTMLSelectElement).value = String(series.bestOf);
  save();
}

document.addEventListener("change", (event) => {
  const target = event.target as HTMLElement;
  if (target.classList.contains("slot-input")) {
    const index = Number((target as HTMLInputElement).dataset.slot);
    const action = currentGame(state.series).actions[index];
    const result = setSlot(state.series, state.gameIndex, index, (target as HTMLInputElement).value, action.role);
    state.series = result.series;
    state.message = result.error ?? "";
    render();
    return;
  }
  if (target.classList.contains("role")) {
    const index = Number((target as HTMLElement).dataset.role);
    const action = currentGame(state.series).actions[index];
    const role = ((target as HTMLSelectElement).value || null) as Role | null;
    state.series = setSlot(state.series, state.gameIndex, index, action.label ?? "", role).series;
    state.message = "";
    render();
  }
});

document.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const gameBtn = target.closest("[data-game]") as HTMLElement | null;
  if (gameBtn) {
    state.gameIndex = Number(gameBtn.dataset.game);
    state.message = "";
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
    state.message = "";
    render();
    return;
  }
  if (target.id === "reset") {
    state = { series: newSeries("fearless", 3), gameIndex: 1, message: "" };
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
  state.series = { ...state.series, mode: (e.target as HTMLSelectElement).value as GameMode };
  state.message = "";
  render();
});

$("bestof").addEventListener("change", (e) => {
  const bestOf = Number((e.target as HTMLSelectElement).value) as 1 | 3 | 5;
  const series = { ...state.series, bestOf };
  state.series = { ...series, games: series.games.slice(0, bestOf) };
  if (state.gameIndex > state.series.games.length) state.gameIndex = state.series.games.length;
  render();
});

render();
