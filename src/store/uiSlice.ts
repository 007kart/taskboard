import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UiState } from "../types";

const uiSlice = createSlice({
  name: "ui",
  initialState: { notice: null } as UiState,
  reducers: {
    setNotice(state, action: PayloadAction<string>) {
      state.notice = action.payload;
    },
    dismissNotice(state) {
      state.notice = null;
    },
  },
});

export const { setNotice, dismissNotice } = uiSlice.actions;
export default uiSlice.reducer;
