import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { FiltersState } from "../types";

export const initialFilters: FiltersState = { search: "", priority: "all", label: "all" };

const filtersSlice = createSlice({
  name: "filters",
  initialState: initialFilters,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setPriorityFilter(state, action: PayloadAction<FiltersState["priority"]>) {
      state.priority = action.payload;
    },
    setLabelFilter(state, action: PayloadAction<string>) {
      state.label = action.payload;
    },
    clearFilters() {
      return initialFilters;
    },
  },
});

export const { setSearch, setPriorityFilter, setLabelFilter, clearFilters } = filtersSlice.actions;
export default filtersSlice.reducer;
