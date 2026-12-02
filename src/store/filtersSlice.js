import { createSlice } from "@reduxjs/toolkit";

export const initialFilters = { search: "", priority: "all", label: "all" };

const filtersSlice = createSlice({
  name: "filters",
  initialState: initialFilters,
  reducers: {
    setSearch(state, action) {
      state.search = action.payload;
    },
    setPriorityFilter(state, action) {
      state.priority = action.payload;
    },
    setLabelFilter(state, action) {
      state.label = action.payload;
    },
    clearFilters() {
      return initialFilters;
    },
  },
});

export const { setSearch, setPriorityFilter, setLabelFilter, clearFilters } = filtersSlice.actions;
export default filtersSlice.reducer;
