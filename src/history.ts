// Undo/redo over the series.
//
// The series itself stays a plain value: history keeps the values before and
// after, so an undo restores the whole board, fearless lockouts included.

import type { Series } from "./draft";

export type History = { past: Series[]; present: Series; future: Series[] };

export function initHistory(series: Series): History {
  return { past: [], present: series, future: [] };
}

export function commit(history: History, next: Series): History {
  if (next === history.present) return history;
  return { past: [...history.past, history.present], present: next, future: [] };
}

export function undo(history: History): History {
  if (!history.past.length) return history;
  const present = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present,
    future: [history.present, ...history.future],
  };
}

export function redo(history: History): History {
  if (!history.future.length) return history;
  const [present, ...future] = history.future;
  return { past: [...history.past, history.present], present, future };
}

export const canUndo = (history: History): boolean => history.past.length > 0;
export const canRedo = (history: History): boolean => history.future.length > 0;
