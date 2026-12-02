import { describe, expect, it } from "vitest";
import { addDaysISO, formatDueDate, isValidISODate, todayISO } from "./date";
import { LIMITS, mergeChecklist, parseChecklistLines, parseLabels, validateTaskForm } from "./validation";
import { exportFileName, parseImport, serializeBoard } from "./exchange";
import { shortcutFor } from "./shortcuts";
import { findColumn, resolveDrop } from "./dnd";
import { makeBoard, makeTask } from "../test/helpers";

describe("date helpers", () => {
  it("formats local dates with zero padding", () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
  it("adds days across month and year boundaries", () => {
    expect(addDaysISO(new Date(2026, 11, 30), 3)).toBe("2027-01-02");
    expect(addDaysISO(new Date(2026, 2, 1), -1)).toBe("2026-02-28");
  });
  it("validates calendar dates", () => {
    expect(isValidISODate("2028-02-29")).toBe(true);
    expect(isValidISODate("2026-02-29")).toBe(false);
    expect(isValidISODate("2026-13-01")).toBe(false);
    expect(isValidISODate("26-1-1")).toBe(false);
  });
  it("formats a due date for display", () => {
    expect(formatDueDate("2027-01-05")).toBe("5 Jan 2027");
  });
});

describe("parseLabels", () => {
  it("trims, drops blanks and removes case-insensitive duplicates", () => {
    expect(parseLabels(" bug, ,Front  end, BUG ,docs")).toEqual(["bug", "Front end", "docs"]);
  });
  it("returns an empty list for an empty string", () => {
    expect(parseLabels("")).toEqual([]);
  });
});

describe("validateTaskForm", () => {
  const ok = {
    title: "  Ship it ",
    description: " done ",
    priority: "high",
    dueDate: "2026-09-09",
    labels: "a, b",
  };

  it("returns trimmed, typed input for valid values", () => {
    expect(validateTaskForm(ok)).toEqual({
      ok: true,
      input: {
        title: "Ship it",
        description: "done",
        priority: "high",
        dueDate: "2026-09-09",
        labels: ["a", "b"],
        checklist: [],
      },
    });
  });

  it("turns an empty due date into null", () => {
    const result = validateTaskForm({ ...ok, dueDate: "" });
    expect(result.ok && result.input.dueDate).toBeNull();
  });

  it("requires a title", () => {
    const result = validateTaskForm({ ...ok, title: "   " });
    expect(result).toEqual({ ok: false, errors: { title: "Title is required." } });
  });

  it("enforces length limits", () => {
    const long = validateTaskForm({
      ...ok,
      title: "x".repeat(LIMITS.title + 1),
      description: "y".repeat(LIMITS.description + 1),
    });
    expect(long.ok).toBe(false);
    if (!long.ok) expect(Object.keys(long.errors).sort()).toEqual(["description", "title"]);
  });

  it("rejects bad priority, bad date and bad labels", () => {
    const bad = validateTaskForm({
      ...ok,
      priority: "urgent",
      dueDate: "2026-02-31",
      labels: "a,b,c,d,e,f",
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(["dueDate", "labels", "priority"]);
    const longLabel = validateTaskForm({ ...ok, labels: "x".repeat(LIMITS.label + 1) });
    expect(longLabel.ok).toBe(false);
  });
});

describe("resolveDrop", () => {
  const columns = makeBoard({
    todo: ["a", "b", "c"].map((id) => makeTask({ id })),
    in_progress: ["x", "y"].map((id) => makeTask({ id })),
  }).columns;

  it("finds the column of a task", () => {
    expect(findColumn(columns, "y")).toBe("in_progress");
    expect(findColumn(columns, "nope")).toBeNull();
  });

  it("appends when dropped on an empty column area", () => {
    expect(resolveDrop(columns, "a", "done")).toEqual({ toColumn: "done", beforeId: null });
  });

  it("inserts before the target when moving to another column", () => {
    expect(resolveDrop(columns, "a", "y")).toEqual({ toColumn: "in_progress", beforeId: "y" });
  });

  it("moving down in the same column lands after the target", () => {
    expect(resolveDrop(columns, "a", "b")).toEqual({ toColumn: "todo", beforeId: "c" });
    expect(resolveDrop(columns, "a", "c")).toEqual({ toColumn: "todo", beforeId: null });
  });

  it("moving up in the same column lands before the target", () => {
    expect(resolveDrop(columns, "c", "a")).toEqual({ toColumn: "todo", beforeId: "a" });
  });

  it("does nothing when dropped on itself or on unknown ids", () => {
    expect(resolveDrop(columns, "a", "a")).toBeNull();
    expect(resolveDrop(columns, "ghost", "b")).toBeNull();
    expect(resolveDrop(columns, "a", "ghost")).toBeNull();
  });
});

describe("checklist helpers", () => {
  it("parses one item per line and ignores blank lines", () => {
    expect(parseChecklistLines("  Write  draft \n\n Review\n   ")).toEqual(["Write draft", "Review"]);
  });

  it("keeps ids and done state for items whose text is unchanged", () => {
    let n = 0;
    const makeId = () => `new-${++n}`;
    const existing = [
      { id: "a", text: "One", done: true },
      { id: "b", text: "Two", done: false },
    ];
    expect(mergeChecklist(existing, ["Two", "Three", "One"], makeId)).toEqual([
      { id: "b", text: "Two", done: false },
      { id: "new-1", text: "Three", done: false },
      { id: "a", text: "One", done: true },
    ]);
  });

  it("matches duplicate lines one-to-one", () => {
    const existing = [{ id: "a", text: "Same", done: true }];
    const result = mergeChecklist(existing, ["Same", "Same"], () => "fresh");
    expect(result).toEqual([
      { id: "a", text: "Same", done: true },
      { id: "fresh", text: "Same", done: false },
    ]);
  });

  it("validates checklist size and item length", () => {
    const base = { title: "T", description: "", priority: "low", dueDate: "", labels: "" };
    const tooMany = validateTaskForm({
      ...base,
      checklist: Array(LIMITS.checklist + 1)
        .fill("x")
        .join("\n"),
    });
    expect(tooMany.ok).toBe(false);
    const tooLong = validateTaskForm({ ...base, checklist: "y".repeat(LIMITS.checklistItem + 1) });
    expect(tooLong.ok).toBe(false);
    const fine = validateTaskForm({ ...base, checklist: "a\nb" }, [], () => "id");
    expect(fine.ok && fine.input.checklist.map((i) => i.text)).toEqual(["a", "b"]);
  });
});

describe("export and import", () => {
  const board = makeBoard({
    todo: [makeTask({ id: "1", checklist: [{ id: "c1", text: "Step", done: true }] })],
    in_progress: [],
    done: [makeTask({ id: "2" })],
  });

  it("round-trips a board through the export format", () => {
    const text = serializeBoard(board, new Date("2026-03-04T10:00:00Z"));
    expect(JSON.parse(text)).toMatchObject({
      app: "taskboard",
      version: 1,
      exportedAt: "2026-03-04T10:00:00.000Z",
    });
    expect(parseImport(text)).toEqual({ ok: true, board });
  });

  it("accepts a bare board object", () => {
    expect(parseImport(JSON.stringify(board))).toEqual({ ok: true, board });
  });

  it("rejects invalid JSON, foreign files and invalid boards", () => {
    expect(parseImport("{nope")).toEqual({ ok: false, error: "That file is not valid JSON." });
    expect(parseImport(JSON.stringify({ app: "other", board }))).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ app: "taskboard", version: 99, board }))).toMatchObject({
      ok: false,
    });
    expect(parseImport(JSON.stringify({ tasks: {}, columns: {} }))).toMatchObject({ ok: false });
    expect(parseImport("null")).toMatchObject({ ok: false });
  });

  it("names the export file after the local date", () => {
    expect(exportFileName(new Date(2026, 2, 4))).toBe("taskboard-2026-03-04.json");
  });
});

describe("shortcutFor", () => {
  const press = (key, target = document.body, mods = {}) => ({ key, target, ...mods });

  it("maps n and / to actions", () => {
    expect(shortcutFor(press("n"), { dialogOpen: false })).toBe("new-task");
    expect(shortcutFor(press("/"), { dialogOpen: false })).toBe("focus-search");
    expect(shortcutFor(press("x"), { dialogOpen: false })).toBeNull();
  });

  it("is ignored while typing, with modifiers, or with a dialog open", () => {
    const input = document.createElement("input");
    expect(shortcutFor(press("n", input), { dialogOpen: false })).toBeNull();
    expect(shortcutFor(press("n", document.body, { ctrlKey: true }), { dialogOpen: false })).toBeNull();
    expect(shortcutFor(press("n"), { dialogOpen: true })).toBeNull();
  });
});
