import { createSelector } from "@reduxjs/toolkit";
import { COLUMN_IDS } from "../types";

export const selectBoard = (state) => state.board;
export const selectFilters = (state) => state.filters;
export const selectNotice = (state) => state.ui.notice;
export const selectUndo = (state) => state.ui.undo;

export function matchesFilters(task, filters) {
  if (filters.priority !== "all" && task.priority !== filters.priority) return false;
  if (filters.label !== "all" && !task.labels.some((l) => l.toLowerCase() === filters.label.toLowerCase())) {
    return false;
  }
  const query = filters.search.trim().toLowerCase();
  if (!query) return true;
  const haystack = [task.title, task.description, ...task.labels, ...task.checklist.map((i) => i.text)]
    .join("\n")
    .toLowerCase();
  return haystack.includes(query);
}

/** Tasks per column, in board order, with the active filters applied. */
export const selectVisibleByColumn = createSelector([selectBoard, selectFilters], (board, filters) => {
  const result = { todo: [], in_progress: [], done: [] };
  for (const column of COLUMN_IDS) {
    result[column] = board.columns[column]
      .map((id) => board.tasks[id])
      .filter((task) => Boolean(task) && matchesFilters(task, filters));
  }
  return result;
});

export const selectTotalByColumn = createSelector([selectBoard], (board) => ({
  todo: board.columns.todo.length,
  in_progress: board.columns.in_progress.length,
  done: board.columns.done.length,
}));

/** Every label in use, case-insensitively unique and sorted. */
export const selectAllLabels = createSelector([selectBoard], (board) => {
  const byKey = new Map();
  for (const task of Object.values(board.tasks)) {
    for (const label of task.labels) {
      if (!byKey.has(label.toLowerCase())) byKey.set(label.toLowerCase(), label);
    }
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
});

export const selectIsFiltering = createSelector(
  [selectFilters],
  (f) => f.search.trim() !== "" || f.priority !== "all" || f.label !== "all",
);

/** A task is overdue when its due date is before today and it is not done. */
export function isOverdue(task, column, today) {
  return column !== "done" && task.dueDate !== null && task.dueDate < today;
}

/** Headline numbers for the board: totals, share done and how many open tasks are overdue. */
export const makeSelectSummary = (today) =>
  createSelector([selectBoard], (board) => {
    const total = Object.keys(board.tasks).length;
    const done = board.columns.done.length;
    let overdue = 0;
    for (const column of COLUMN_IDS) {
      for (const id of board.columns[column]) {
        if (isOverdue(board.tasks[id], column, today)) overdue++;
      }
    }
    return { total, done, overdue, percentDone: total === 0 ? 0 : Math.round((done / total) * 100) };
  });
