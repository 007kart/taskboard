import { describe, expect, it, vi } from "vitest";
import {
  CORRUPT_MESSAGE,
  STORAGE_KEY,
  loadBoard,
  parseBoard,
  sampleBoard,
  saveBoard,
} from "./persistence";
import { makePersistentStore } from "./index";
import { addTask } from "./boardSlice";
import { makeBoard, makeTask } from "../test/helpers";

class MemoryStorage {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const valid = () => makeBoard({ todo: [makeTask({ id: "a", labels: ["x"], dueDate: "2026-03-04" })], done: [makeTask({ id: "b" })] });

describe("parseBoard", () => {
  it("accepts a consistent board", () => {
    expect(parseBoard(JSON.parse(JSON.stringify(valid())))).toEqual(valid());
  });

  it.each([
    ["null", null],
    ["an array", []],
    ["missing columns", { tasks: {} }],
    ["a task with an empty title", { ...valid(), tasks: { a: makeTask({ id: "a", title: " " }), b: makeTask({ id: "b" }) } }],
    ["a task with a bad priority", { ...valid(), tasks: { a: { ...makeTask({ id: "a" }), priority: "urgent" }, b: makeTask({ id: "b" }) } }],
    ["a task with an impossible date", { ...valid(), tasks: { a: makeTask({ id: "a", dueDate: "2026-02-30" }), b: makeTask({ id: "b" }) } }],
    ["a task id that differs from its key", { ...valid(), tasks: { a: makeTask({ id: "zzz" }), b: makeTask({ id: "b" }) } }],
    ["a column id with no task", { ...valid(), columns: { todo: ["a", "ghost"], in_progress: [], done: ["b"] } }],
    ["a task in two columns", { ...valid(), columns: { todo: ["a"], in_progress: ["a"], done: ["b"] } }],
    ["a task in no column", { ...valid(), columns: { todo: ["a"], in_progress: [], done: [] } }],
  ])("rejects %s", (_name, value) => {
    expect(parseBoard(value)).toBeNull();
  });
});

describe("loadBoard", () => {
  it("returns the sample board on first visit", () => {
    const result = loadBoard(new MemoryStorage());
    expect(result.error).toBeNull();
    expect(Object.keys(result.board.tasks)).toHaveLength(5);
    expect(parseBoard(result.board)).not.toBeNull();
  });

  it("loads a saved board", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(valid()));
    expect(loadBoard(storage)).toEqual({ board: valid(), error: null });
  });

  it("starts empty and reports an error for invalid JSON", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, "{not json");
    const result = loadBoard(storage);
    expect(result.error).toBe(CORRUPT_MESSAGE);
    expect(Object.keys(result.board.tasks)).toHaveLength(0);
  });

  it("starts empty and reports an error for the wrong shape", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({ tasks: 5 }));
    expect(loadBoard(storage).error).toBe(CORRUPT_MESSAGE);
  });

  it("copes with storage that throws on read", () => {
    const storage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: vi.fn(),
    };
    expect(loadBoard(storage).error).toBe(CORRUPT_MESSAGE);
  });

  it("makes sample due dates relative to today, with one overdue task", () => {
    const now = new Date(2026, 5, 15);
    const dates = Object.values(sampleBoard(now).tasks).map((t) => t.dueDate);
    expect(dates).toContain("2026-06-13");
    expect(dates).toContain("2026-06-18");
  });
});

describe("saveBoard", () => {
  it("writes JSON and returns true", () => {
    const storage = new MemoryStorage();
    expect(saveBoard(storage, valid())).toBe(true);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual(valid());
  });

  it("returns false when the browser refuses the write", () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    expect(saveBoard(storage, valid())).toBe(false);
  });
});

describe("makePersistentStore", () => {
  it("saves the board after changes", () => {
    const storage = new MemoryStorage();
    const store = makePersistentStore(storage as unknown as Storage);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    store.dispatch(addTask({ title: "New one", description: "", priority: "low", dueDate: null, labels: [] }));
    const saved = parseBoard(JSON.parse(storage.getItem(STORAGE_KEY)!));
    expect(Object.values(saved!.tasks).some((t) => t.title === "New one")).toBe(true);
  });

  it("raises a notice if saving fails", () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("full");
      },
    };
    const store = makePersistentStore(storage as unknown as Storage);
    store.dispatch(addTask({ title: "x", description: "", priority: "low", dueDate: null, labels: [] }));
    expect(store.getState().ui.notice).toMatch(/could not be saved/);
  });

  it("starts with a notice when the stored board is corrupt", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, "garbage");
    expect(makePersistentStore(storage as unknown as Storage).getState().ui.notice).toBe(CORRUPT_MESSAGE);
  });
});
