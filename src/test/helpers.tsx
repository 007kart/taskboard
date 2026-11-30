import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { makeStore } from "../store";
import type { BoardState, Task } from "../types";

export function makeTask(overrides: Partial<Task> & { id: string }): Task {
  return {
    title: `Task ${overrides.id}`,
    description: "",
    priority: "medium",
    dueDate: null,
    labels: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeBoard(columns: Partial<Record<keyof BoardState["columns"], Task[]>>): BoardState {
  const board: BoardState = { tasks: {}, columns: { todo: [], in_progress: [], done: [] } };
  for (const [column, tasks] of Object.entries(columns) as [keyof BoardState["columns"], Task[]][]) {
    for (const task of tasks) {
      board.tasks[task.id] = task;
      board.columns[column].push(task.id);
    }
  }
  return board;
}

export function renderWithStore(ui: ReactElement, board?: BoardState) {
  const store = makeStore(board ? { board } : undefined);
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}
