import { createSlice, nanoid } from "@reduxjs/toolkit";
import { COLUMN_IDS } from "../types";

export const emptyBoard = () => ({
  tasks: {},
  columns: { todo: [], in_progress: [], done: [] },
});

const initialState = emptyBoard();

function removeFromColumns(state, id) {
  for (const column of COLUMN_IDS) {
    state.columns[column] = state.columns[column].filter((x) => x !== id);
  }
}

const boardSlice = createSlice({
  name: "board",
  initialState,
  reducers: {
    addTask: {
      reducer(state, action) {
        const { task, column } = action.payload;
        state.tasks[task.id] = task;
        state.columns[column].push(task.id);
      },
      prepare(input, column = "todo") {
        const task = { checklist: [], ...input, id: nanoid(), createdAt: new Date().toISOString() };
        return { payload: { task, column } };
      },
    },
    updateTask(state, action) {
      const task = state.tasks[action.payload.id];
      if (task) Object.assign(task, action.payload.changes);
    },
    deleteTask(state, action) {
      delete state.tasks[action.payload];
      removeFromColumns(state, action.payload);
    },
    toggleChecklistItem(state, action) {
      const { taskId, itemId } = action.payload;
      const item = state.tasks[taskId]?.checklist.find((i) => i.id === itemId);
      if (item) item.done = !item.done;
    },
    /** Puts deleted tasks back where they were. `items` are { task, column, index } snapshots. */
    restoreTasks(state, action) {
      const items = [...action.payload].sort((a, b) => a.index - b.index);
      for (const { task, column, index } of items) {
        if (state.tasks[task.id]) continue;
        state.tasks[task.id] = task;
        state.columns[column].splice(Math.min(index, state.columns[column].length), 0, task.id);
      }
    },
    /** Replaces the whole board, e.g. after an import. */
    replaceBoard(_state, action) {
      return action.payload;
    },
    moveTask(state, action) {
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

export const { addTask, updateTask, deleteTask, moveTask, toggleChecklistItem, restoreTasks, replaceBoard } =
  boardSlice.actions;
export default boardSlice.reducer;
