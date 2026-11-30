import { combineReducers, configureStore } from "@reduxjs/toolkit";
import board from "./boardSlice";
import filters from "./filtersSlice";
import ui, { setNotice } from "./uiSlice";
import { loadBoard, saveBoard, SAVE_FAILED_MESSAGE } from "./persistence";
import type { UiState } from "../types";

const rootReducer = combineReducers({ board, filters, ui });

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];

export function makeStore(preloaded?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState: preloaded });
}

/** Store backed by a Storage object: loads on start, saves when the board changes. */
export function makePersistentStore(storage: Storage = window.localStorage) {
  const { board: loaded, error } = loadBoard(storage);
  const ui: UiState = { notice: error };
  const store = makeStore({ board: loaded, ui });

  let previous = store.getState().board;
  store.subscribe(() => {
    const current = store.getState().board;
    if (current === previous) return;
    previous = current;
    if (!saveBoard(storage, current)) store.dispatch(setNotice(SAVE_FAILED_MESSAGE));
  });
  return store;
}
