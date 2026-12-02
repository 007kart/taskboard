import { describe, expect, it } from "vitest";
import { makeStore } from "./index";
import { clearFilters, setLabelFilter, setPriorityFilter, setSearch } from "./filtersSlice";
import {
  isOverdue,
  makeSelectSummary,
  matchesFilters,
  selectAllLabels,
  selectIsFiltering,
  selectTotalByColumn,
  selectVisibleByColumn,
} from "./selectors";
import { makeBoard, makeTask } from "../test/helpers";

function setup() {
  const board = makeBoard({
    todo: [
      makeTask({ id: "1", title: "Fix login bug", priority: "high", labels: ["Bug", "frontend"] }),
      makeTask({ id: "2", title: "Write docs", description: "README and guides", labels: ["docs"] }),
    ],
    in_progress: [makeTask({ id: "3", title: "Refactor API", priority: "low", labels: ["bug"] })],
    done: [makeTask({ id: "4", title: "Set up CI", priority: "high" })],
  });
  return makeStore({ board });
}

const titles = (state) =>
  Object.values(selectVisibleByColumn(state)).map((tasks) => tasks.map((t) => t.title));

describe("selectors", () => {
  it("returns every task in board order when no filter is set", () => {
    const store = setup();
    expect(titles(store.getState())).toEqual([
      ["Fix login bug", "Write docs"],
      ["Refactor API"],
      ["Set up CI"],
    ]);
    expect(selectIsFiltering(store.getState())).toBe(false);
  });

  it("searches title, description and labels, ignoring case", () => {
    const store = setup();
    store.dispatch(setSearch("LOGIN"));
    expect(titles(store.getState())).toEqual([["Fix login bug"], [], []]);
    store.dispatch(setSearch("guides"));
    expect(titles(store.getState())).toEqual([["Write docs"], [], []]);
    store.dispatch(setSearch("frontend"));
    expect(titles(store.getState())).toEqual([["Fix login bug"], [], []]);
    expect(selectIsFiltering(store.getState())).toBe(true);
  });

  it("treats a whitespace-only search as no filter", () => {
    const store = setup();
    store.dispatch(setSearch("   "));
    expect(selectIsFiltering(store.getState())).toBe(false);
    expect(titles(store.getState()).flat()).toHaveLength(4);
  });

  it("filters by priority", () => {
    const store = setup();
    store.dispatch(setPriorityFilter("high"));
    expect(titles(store.getState())).toEqual([["Fix login bug"], [], ["Set up CI"]]);
  });

  it("filters by label without caring about case", () => {
    const store = setup();
    store.dispatch(setLabelFilter("bug"));
    expect(titles(store.getState())).toEqual([["Fix login bug"], ["Refactor API"], []]);
  });

  it("combines filters and can clear them", () => {
    const store = setup();
    store.dispatch(setLabelFilter("bug"));
    store.dispatch(setPriorityFilter("low"));
    expect(titles(store.getState())).toEqual([[], ["Refactor API"], []]);
    store.dispatch(clearFilters());
    expect(titles(store.getState()).flat()).toHaveLength(4);
  });

  it("reports unfiltered totals per column", () => {
    const store = setup();
    store.dispatch(setSearch("nothing matches this"));
    expect(selectTotalByColumn(store.getState())).toEqual({ todo: 2, in_progress: 1, done: 1 });
  });

  it("lists labels once each, sorted, merging different casing", () => {
    expect(selectAllLabels(setup().getState())).toEqual(["Bug", "docs", "frontend"]);
  });

  it("returns the same result object while inputs are unchanged", () => {
    const store = setup();
    expect(selectVisibleByColumn(store.getState())).toBe(selectVisibleByColumn(store.getState()));
  });

  describe("isOverdue", () => {
    const task = makeTask({ id: "t", dueDate: "2026-05-10" });

    it("is true when the due date is before today", () => {
      expect(isOverdue(task, "todo", "2026-05-11")).toBe(true);
      expect(isOverdue(task, "in_progress", "2026-06-01")).toBe(true);
    });
    it("is false on the due date and before it", () => {
      expect(isOverdue(task, "todo", "2026-05-10")).toBe(false);
      expect(isOverdue(task, "todo", "2026-05-09")).toBe(false);
    });
    it("is false for finished tasks and tasks without a due date", () => {
      expect(isOverdue(task, "done", "2026-06-01")).toBe(false);
      expect(isOverdue(makeTask({ id: "n", dueDate: null }), "todo", "2026-06-01")).toBe(false);
    });
  });
});

describe("search and summary with checklists", () => {
  it("finds tasks by checklist item text", () => {
    const task = makeTask({ id: "1", checklist: [{ id: "c", text: "Order pizza", done: false }] });
    expect(matchesFilters(task, { search: "pizza", priority: "all", label: "all" })).toBe(true);
    expect(matchesFilters(task, { search: "sushi", priority: "all", label: "all" })).toBe(false);
  });

  it("summarises totals, percent done and overdue tasks", () => {
    const board = makeBoard({
      todo: [makeTask({ id: "1", dueDate: "2026-01-01" }), makeTask({ id: "2", dueDate: "2026-12-31" })],
      in_progress: [makeTask({ id: "3", dueDate: "2026-01-02" })],
      done: [makeTask({ id: "4", dueDate: "2026-01-01" })],
    });
    expect(makeSelectSummary("2026-06-01")({ board })).toEqual({
      total: 4,
      done: 1,
      overdue: 2,
      percentDone: 25,
    });
  });

  it("reports zero percent for an empty board", () => {
    const board = makeBoard({});
    expect(makeSelectSummary("2026-06-01")({ board })).toEqual({
      total: 0,
      done: 0,
      overdue: 0,
      percentDone: 0,
    });
  });
});
