import { COLUMN_IDS, PRIORITIES } from "../types";
import { addDaysISO, isValidISODate } from "../lib/date";
import { LIMITS } from "../lib/validation";
import { emptyBoard } from "./boardSlice";

export const STORAGE_KEY = "taskboard:v1";

export const CORRUPT_MESSAGE =
  "Your saved board could not be read, so TaskBoard started with an empty board.";
export const SAVE_FAILED_MESSAGE =
  "Changes could not be saved in this browser. They will be lost when you close the tab.";

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Boards saved before checklists existed have no `checklist`; treat that as an empty one. */
function parseChecklist(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > LIMITS.checklist) return null;
  const ids = new Set();
  const items = [];
  for (const raw of value) {
    if (!isRecord(raw)) return null;
    const { id, text, done } = raw;
    if (typeof id !== "string" || id === "" || ids.has(id)) return null;
    if (typeof text !== "string" || text.trim() === "" || text.length > LIMITS.checklistItem) return null;
    if (typeof done !== "boolean") return null;
    ids.add(id);
    items.push({ id, text, done });
  }
  return items;
}

function parseTask(id, value) {
  if (!isRecord(value)) return null;
  const { title, description, priority, dueDate, labels, createdAt } = value;
  if (value.id !== id) return null;
  if (typeof title !== "string" || title.trim() === "") return null;
  if (typeof description !== "string") return null;
  if (typeof priority !== "string" || !PRIORITIES.includes(priority)) return null;
  if (dueDate !== null && (typeof dueDate !== "string" || !isValidISODate(dueDate))) return null;
  if (!Array.isArray(labels) || !labels.every((l) => typeof l === "string")) return null;
  if (typeof createdAt !== "string") return null;
  const checklist = parseChecklist(value.checklist);
  if (checklist === null) return null;
  return {
    id,
    title,
    description,
    priority: priority,
    dueDate,
    labels: labels,
    checklist,
    createdAt,
  };
}

/** Returns a valid board, or null if the stored value is not a consistent board. */
export function parseBoard(value) {
  if (!isRecord(value) || !isRecord(value.tasks) || !isRecord(value.columns)) return null;

  const tasks = {};
  for (const [id, raw] of Object.entries(value.tasks)) {
    const task = parseTask(id, raw);
    if (!task) return null;
    tasks[id] = task;
  }

  const columns = emptyBoard().columns;
  const placed = new Set();
  for (const column of COLUMN_IDS) {
    const ids = value.columns[column];
    if (!Array.isArray(ids)) return null;
    for (const id of ids) {
      if (typeof id !== "string" || !tasks[id] || placed.has(id)) return null;
      placed.add(id);
      columns[column].push(id);
    }
  }
  if (placed.size !== Object.keys(tasks).length) return null;

  return { tasks, columns };
}

/** A small starter board so a first visit does not look empty. */
export function sampleBoard(now = new Date()) {
  const make = (id, title, description, priority, dueInDays, labels, checklist = []) => ({
    id,
    title,
    description,
    priority,
    dueDate: dueInDays === null ? null : addDaysISO(now, dueInDays),
    labels,
    checklist: checklist.map(([text, done], i) => ({ id: `${id}-c${i + 1}`, text, done })),
    createdAt: now.toISOString(),
  });
  const list = [
    make("sample-1", "Plan the sprint", "List what the team can finish this week.", "high", -2, ["planning"]),
    make(
      "sample-2",
      "Write the project README",
      "Cover setup, scripts and architecture.",
      "medium",
      3,
      ["docs"],
      [
        ["Describe the setup steps", true],
        ["List the npm scripts", true],
        ["Add a screenshot", false],
        ["Explain the architecture", false],
      ],
    ),
    make("sample-3", "Fix the login redirect", "Users land on a blank page after signing in.", "high", 1, [
      "bug",
      "frontend",
    ]),
    make("sample-4", "Review pull requests", "", "low", null, ["review"]),
    make("sample-5", "Set up the CI pipeline", "Run lint, tests and build on every push.", "medium", -7, [
      "devops",
    ]),
  ];
  const tasks = Object.fromEntries(list.map((t) => [t.id, t]));
  return {
    tasks,
    columns: {
      todo: ["sample-1", "sample-2"],
      in_progress: ["sample-3", "sample-4"],
      done: ["sample-5"],
    },
  };
}

export function loadBoard(storage, now = new Date()) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { board: emptyBoard(), error: CORRUPT_MESSAGE };
  }
  if (raw === null) return { board: sampleBoard(now), error: null };

  try {
    const board = parseBoard(JSON.parse(raw));
    if (board) return { board, error: null };
  } catch {
    // fall through to the error result
  }
  return { board: emptyBoard(), error: CORRUPT_MESSAGE };
}

/** Returns false when the browser refused the write (private mode, quota). */
export function saveBoard(storage, board) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(board));
    return true;
  } catch {
    return false;
  }
}
