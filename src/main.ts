import {
  ROLES,
  addGame,
  currentGame,
  currentStep,
  lockedFromEarlierGames,
  newSeries,
  parseSeries,
  readComposition,
  setSlot,
  tendencies,
  undoLast,
  type GameMode,
  type Role,
  type Series,
} from "./draft";
import { canRedo, canUndo, commit, initHistory, redo, undo, type History } from "./history";
import { formatSummary } from "./summary";

type State = { history: History; gameIndex: number; message: string };
const KEY = "draftroom.series.v3";
const LEGACY_KEY = "draftroom.series.v2";

function load(): State {
  try {
    for (const key of [KEY, LEGACY_KEY]) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { series: Series; gameIndex: number };
      if (parsed.series?.games?.length) {
        return { history: initHistory(parsed.series), gameIndex: parsed.gameIndex ?? 1, message: "" };
      }
    }
  } catch {
    /* ignore a corrupt save: start a fresh series */
  }
  return { history: initHistory(newSeries("fearless", 3)), gameIndex: 1, message: "" };
}

let state: State = load();
const $ = (id: string) => document.getElementById(id)!;

function save() {
  localStorage.setItem(KEY, JSON.stringify({ series: state.history.present, gameIndex: state.gameIndex }));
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

function tendencyLine(title: string, items: { label: string; count: number }[]) {
  const body = items.length
    ? items.map((i) => `<span>${escapeAttr(i.label)}${i.count > 1 ? ` ×${i.count}` : ""}</span>`).join("")
    : `<em>none yet</em>`;
  return `<p class="tendency"><strong>${title}</strong> ${body}</p>`;
}

function render() {
  const series = state.history.present;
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

  const undoDisabled = canUndo(state.history) ? "" : " disabled";
  const redoDisabled = canRedo(state.history) ? "" : " disabled";
  const turn = step ? `<div class="turn">${step.side.toUpperCase()}<strong>${step.type}</strong></div>` : `<div class="turn done">Draft complete</div>`;
  $("step").innerHTML = `${turn}
    <div class="history">
      <button id="undo" class="ghost"${undoDisabled}>Undo</button>
      <button id="redo" class="ghost"${redoDisabled}>Redo</button>
    </div>`;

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

  const tend = tendencies(series, state.gameIndex);
  $("tendencies").innerHTML = `<h4>Tendencies in this series</h4>
    <p class="hint">Counted from the games on this board up to game ${state.gameIndex}.</p>
    ${tendencyLine("Blue bans", tend.blue.bans)}
    ${tendencyLine("Blue picks", tend.blue.picks)}
    ${tendencyLine("Red bans", tend.red.bans)}
    ${tendencyLine("Red picks", tend.red.picks)}`;

  $("message").textContent = state.message;
  ($("mode") as HTMLSelectElement).value = series.mode;
  ($("bestof") as HTMLSelectElement).value = String(series.bestOf);
  save();
}

function apply(next: Series, message = "") {
  state.history = commit(state.history, next);
  state.message = message;
  render();
}

document.addEventListener("change", (event) => {
  const target = event.target as HTMLElement;
  if (target.classList.contains("slot-input")) {
    const index = Number((target as HTMLInputElement).dataset.slot);
    const action = currentGame(state.history.present).actions[index];
    const result = setSlot(state.history.present, state.gameIndex, index, (target as HTMLInputElement).value, action.role);
    apply(result.series, result.error ?? "");
    return;
  }
  if (target.classList.contains("role")) {
    const index = Number((target as HTMLElement).dataset.role);
    const action = currentGame(state.history.present).actions[index];
    const role = ((target as HTMLSelectElement).value || null) as Role | null;
    apply(setSlot(state.history.present, state.gameIndex, index, action.label ?? "", role).series);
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
    const next = addGame(state.history.present);
    state.gameIndex = next.games.length;
    apply(next);
    return;
  }
  if (target.id === "undo") {
    state.history = undo(state.history);
    state.message = "";
    render();
    return;
  }
  if (target.id === "redo") {
    state.history = redo(state.history);
    state.message = "";
    render();
    return;
  }
  if (target.id === "undo-last") {
    apply(undoLast(state.history.present, state.gameIndex));
    return;
  }
  if (target.id === "reset") {
    state = { history: initHistory(newSeries("fearless", 3)), gameIndex: 1, message: "" };
    render();
    return;
  }
  if (target.id === "copy-summary") {
    const summary = formatSummary(state.history.present);
    void (async () => {
      try {
        await navigator.clipboard.writeText(summary);
        state.message = "Summary copied to clipboard.";
      } catch {
        state.message = "Could not copy summary to clipboard.";
      }
      render();
    })();
    return;
  }
  if (target.id === "export") {
    const blob = new Blob([JSON.stringify(state.history.present, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "draftroom-series.json";
    a.click();
    return;
  }
  if (target.id === "import") {
    ($("import-file") as HTMLInputElement).click();
  }
});

document.addEventListener("keydown", (event) => {
  const mod = event.metaKey || event.ctrlKey;
  if (!mod) return;
  const key = event.key.toLowerCase();
  if (key !== "z" && key !== "y") return;
  const wantRedo = key === "y" || (key === "z" && event.shiftKey);
  event.preventDefault();
  state.history = wantRedo ? redo(state.history) : undo(state.history);
  state.message = "";
  render();
});

$("import-file").addEventListener("change", async (event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const text = await file.text();
  const result = parseSeries(text);
  input.value = "";
  if (!result.series) {
    state.message = `Import failed: ${result.error}`;
    render();
    return;
  }
  state.history = initHistory(result.series);
  state.gameIndex = result.series.games.length;
  state.message = `Imported ${file.name}.`;
  render();
});

$("mode").addEventListener("change", (e) => {
  apply({ ...state.history.present, mode: (e.target as HTMLSelectElement).value as GameMode });
});

$("bestof").addEventListener("change", (e) => {
  const bestOf = Number((e.target as HTMLSelectElement).value) as 1 | 3 | 5;
  const series = { ...state.history.present, bestOf };
  const trimmed = { ...series, games: series.games.slice(0, bestOf) };
  if (state.gameIndex > trimmed.games.length) state.gameIndex = trimmed.games.length;
  apply(trimmed);
});

render();
