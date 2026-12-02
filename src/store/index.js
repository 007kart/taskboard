import { combineReducers, configureStore } from "@reduxjs/toolkit";
import board from "./boardSlice";
import filters from "./filtersSlice";
import ui, { setNotice } from "./uiSlice";
import { loadBoard, saveBoard, SAVE_FAILED_MESSAGE } from "./persistence";

const rootReducer = combineReducers({ board, filters, ui });

export function makeStore(preloaded) {
  return configureStore({ reducer: rootReducer, preloadedState: preloaded });
}

/** Store backed by a Storage object: loads on start, saves when the board changes. */
export function makePersistentStore(storage = window.localStorage) {
  const { board: loaded, error } = loadBoard(storage);
  const ui = { notice: error, undo: null };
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
