import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";
import { COLUMN_IDS, type BoardState, type ColumnId, type Task, type TaskInput } from "../types";

export const emptyBoard = (): BoardState => ({
  tasks: {},
  columns: { todo: [], in_progress: [], done: [] },
});

const initialState: BoardState = emptyBoard();

function removeFromColumns(state: BoardState, id: string) {
  for (const column of COLUMN_IDS) {
    state.columns[column] = state.columns[column].filter((x) => x !== id);
  }
}

const boardSlice = createSlice({
  name: "board",
  initialState,
  reducers: {
    addTask: {
      reducer(state, action: PayloadAction<{ task: Task; column: ColumnId }>) {
        const { task, column } = action.payload;
        state.tasks[task.id] = task;
        state.columns[column].push(task.id);
      },
      prepare(input: TaskInput, column: ColumnId = "todo") {
        const task: Task = { ...input, id: nanoid(), createdAt: new Date().toISOString() };
        return { payload: { task, column } };
      },
    },
    updateTask(state, action: PayloadAction<{ id: string; changes: TaskInput }>) {
      const task = state.tasks[action.payload.id];
      if (task) Object.assign(task, action.payload.changes);
    },
    deleteTask(state, action: PayloadAction<string>) {
      delete state.tasks[action.payload];
      removeFromColumns(state, action.payload);
    },
    moveTask(
      state,
      action: PayloadAction<{ id: string; toColumn: ColumnId; beforeId: string | null }>,
    ) {
      const { id, toColumn, beforeId } = action.payload;
      if (!state.tasks[id] || id === beforeId) return;
      removeFromColumns(state, id);
      const list = state.columns[toColumn];
      const index = beforeId ? list.indexOf(beforeId) : -1;
      if (index === -1) list.push(id);
      else list.splice(index, 0, id);
    },
  },
});

export const { addTask, updateTask, deleteTask, moveTask } = boardSlice.actions;
export default boardSlice.reducer;
