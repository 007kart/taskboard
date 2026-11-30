import { describe, expect, it } from "vitest";
import reducer, { addTask, deleteTask, emptyBoard, moveTask, updateTask } from "./boardSlice";
import { makeBoard, makeTask } from "../test/helpers";

const input = {
  title: "Write tests",
  description: "Cover the reducers",
  priority: "high" as const,
  dueDate: "2026-12-31",
  labels: ["qa"],
};

describe("boardSlice", () => {
  it("adds a task to the To Do column by default", () => {
    const state = reducer(emptyBoard(), addTask(input));
    const [id] = state.columns.todo;
    expect(state.columns.todo).toHaveLength(1);
    expect(state.tasks[id]).toMatchObject(input);
    expect(state.tasks[id].id).toBe(id);
    expect(Number.isNaN(Date.parse(state.tasks[id].createdAt))).toBe(false);
  });

  it("adds a task to the requested column and gives each task a unique id", () => {
    let state = reducer(emptyBoard(), addTask(input, "in_progress"));
    state = reducer(state, addTask(input, "in_progress"));
    expect(state.columns.in_progress).toHaveLength(2);
    expect(new Set(state.columns.in_progress).size).toBe(2);
    expect(state.columns.todo).toEqual([]);
  });

  it("updates a task without moving it", () => {
    const board = makeBoard({ todo: [makeTask({ id: "a" }), makeTask({ id: "b" })] });
    const state = reducer(board, updateTask({ id: "a", changes: { ...input, title: "Renamed" } }));
    expect(state.tasks.a.title).toBe("Renamed");
    expect(state.tasks.a.priority).toBe("high");
    expect(state.tasks.a.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(state.columns.todo).toEqual(["a", "b"]);
  });

  it("ignores updates for unknown ids", () => {
    const board = makeBoard({ todo: [makeTask({ id: "a" })] });
    expect(reducer(board, updateTask({ id: "zzz", changes: input }))).toEqual(board);
  });

  it("deletes a task from the task map and its column", () => {
    const board = makeBoard({ done: [makeTask({ id: "a" }), makeTask({ id: "b" })] });
    const state = reducer(board, deleteTask("a"));
    expect(state.tasks.a).toBeUndefined();
    expect(state.columns.done).toEqual(["b"]);
  });

  describe("moveTask", () => {
    const board = () =>
      makeBoard({
        todo: [makeTask({ id: "a" }), makeTask({ id: "b" }), makeTask({ id: "c" })],
        in_progress: [makeTask({ id: "x" })],
      });

    it("moves a task to the end of another column", () => {
      const state = reducer(board(), moveTask({ id: "a", toColumn: "in_progress", beforeId: null }));
      expect(state.columns.todo).toEqual(["b", "c"]);
      expect(state.columns.in_progress).toEqual(["x", "a"]);
    });

    it("inserts before a given task in another column", () => {
      const state = reducer(board(), moveTask({ id: "b", toColumn: "in_progress", beforeId: "x" }));
      expect(state.columns.in_progress).toEqual(["b", "x"]);
      expect(state.columns.todo).toEqual(["a", "c"]);
    });

    it("reorders within a column", () => {
      const state = reducer(board(), moveTask({ id: "c", toColumn: "todo", beforeId: "a" }));
      expect(state.columns.todo).toEqual(["c", "a", "b"]);
    });

    it("moves to the end of the same column when beforeId is null", () => {
      const state = reducer(board(), moveTask({ id: "a", toColumn: "todo", beforeId: null }));
      expect(state.columns.todo).toEqual(["b", "c", "a"]);
    });

    it("appends when the beforeId is not in the target column", () => {
      const state = reducer(board(), moveTask({ id: "a", toColumn: "done", beforeId: "nope" }));
      expect(state.columns.done).toEqual(["a"]);
    });

    it("keeps every task in exactly one column", () => {
      const state = reducer(board(), moveTask({ id: "a", toColumn: "done", beforeId: null }));
      const all = [...state.columns.todo, ...state.columns.in_progress, ...state.columns.done];
      expect(all.sort()).toEqual(["a", "b", "c", "x"]);
    });

    it("ignores unknown tasks", () => {
      const before = board();
      expect(reducer(before, moveTask({ id: "nope", toColumn: "done", beforeId: null }))).toEqual(before);
    });
  });
});
