import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { makeStore } from "../store";

export function makeTask(overrides) {
  return {
    title: `Task ${overrides.id}`,
    description: "",
    priority: "medium",
    dueDate: null,
    labels: [],
    checklist: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeBoard(columns) {
  const board = { tasks: {}, columns: { todo: [], in_progress: [], done: [] } };
  for (const [column, tasks] of Object.entries(columns)) {
    for (const task of tasks) {
      board.tasks[task.id] = task;
      board.columns[column].push(task.id);
    }
  }
  return board;
}

export function renderWithStore(ui, board) {
  const store = makeStore(board ? { board } : undefined);
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}
