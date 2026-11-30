import { createSelector } from "@reduxjs/toolkit";
import { COLUMN_IDS, type ColumnId, type Task } from "../types";
import type { RootState } from "./index";

export const selectBoard = (state: RootState) => state.board;
export const selectFilters = (state: RootState) => state.filters;
export const selectNotice = (state: RootState) => state.ui.notice;

export function matchesFilters(task: Task, filters: RootState["filters"]): boolean {
  if (filters.priority !== "all" && task.priority !== filters.priority) return false;
  if (filters.label !== "all" && !task.labels.some((l) => l.toLowerCase() === filters.label.toLowerCase())) {
    return false;
  }
  const query = filters.search.trim().toLowerCase();
  if (!query) return true;
  const haystack = [task.title, task.description, ...task.labels].join("\n").toLowerCase();
  return haystack.includes(query);
}

/** Tasks per column, in board order, with the active filters applied. */
export const selectVisibleByColumn = createSelector(
  [selectBoard, selectFilters],
  (board, filters): Record<ColumnId, Task[]> => {
    const result = { todo: [], in_progress: [], done: [] } as Record<ColumnId, Task[]>;
    for (const column of COLUMN_IDS) {
      result[column] = board.columns[column]
        .map((id) => board.tasks[id])
        .filter((task): task is Task => Boolean(task) && matchesFilters(task, filters));
    }
    return result;
  },
);

export const selectTotalByColumn = createSelector([selectBoard], (board) => ({
  todo: board.columns.todo.length,
  in_progress: board.columns.in_progress.length,
  done: board.columns.done.length,
}));

/** Every label in use, case-insensitively unique and sorted. */
export const selectAllLabels = createSelector([selectBoard], (board): string[] => {
  const byKey = new Map<string, string>();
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
export function isOverdue(task: Task, column: ColumnId, today: string): boolean {
  return column !== "done" && task.dueDate !== null && task.dueDate < today;
}
