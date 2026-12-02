import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  initialState: { notice: null, undo: null },
  reducers: {
    setNotice(state, action) {
      state.notice = action.payload;
    },
    dismissNotice(state) {
      state.notice = null;
    },
    /** Remembers the last deletion so it can be undone: { label, items: [{ task, column, index }] }. */
    setUndo(state, action) {
      state.undo = action.payload;
    },
    clearUndo(state) {
      state.undo = null;
    },
  },
});

export const { setNotice, dismissNotice, setUndo, clearUndo } = uiSlice.actions;
export default uiSlice.reducer;
