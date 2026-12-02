import { PRIORITIES } from "../types";
import { isValidISODate } from "./date";

export const LIMITS = {
  title: 100,
  description: 500,
  labels: 5,
  label: 20,
  checklist: 10,
  checklistItem: 80,
};

/** One checklist item per line; blank lines are ignored. */
export function parseChecklistLines(raw) {
  return raw
    .split("\n")
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

/**
 * Turns the edited lines back into checklist items. An item keeps its id and done state when a line
 * still has the same text as an existing one, so editing a task doesn't reset its progress.
 */
export function mergeChecklist(existing, lines, makeId) {
  const pool = [...existing];
  return lines.map((text) => {
    const at = pool.findIndex((item) => item.text === text);
    if (at === -1) return { id: makeId(), text, done: false };
    return pool.splice(at, 1)[0];
  });
}

export function parseLabels(raw) {
  const seen = new Set();
  const result = [];
  for (const part of raw.split(",")) {
    const label = part.trim().replace(/\s+/g, " ");
    const key = label.toLowerCase();
    if (label && !seen.has(key)) {
      seen.add(key);
      result.push(label);
    }
  }
  return result;
}

export function validateTaskForm(values, existingChecklist = [], makeId = () => crypto.randomUUID()) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const labels = parseLabels(values.labels);
  const checklistLines = parseChecklistLines(values.checklist ?? "");

  if (!title) errors.title = "Title is required.";
  else if (title.length > LIMITS.title) errors.title = `Title must be ${LIMITS.title} characters or fewer.`;

  if (description.length > LIMITS.description) {
    errors.description = `Description must be ${LIMITS.description} characters or fewer.`;
  }

  if (!PRIORITIES.includes(values.priority)) {
    errors.priority = "Choose a priority.";
  }

  if (values.dueDate && !isValidISODate(values.dueDate)) {
    errors.dueDate = "Enter a valid date.";
  }

  if (labels.length > LIMITS.labels) {
    errors.labels = `Use at most ${LIMITS.labels} labels.`;
  } else if (labels.some((l) => l.length > LIMITS.label)) {
    errors.labels = `Each label must be ${LIMITS.label} characters or fewer.`;
  }

  if (checklistLines.length > LIMITS.checklist) {
    errors.checklist = `Use at most ${LIMITS.checklist} checklist items.`;
  } else if (checklistLines.some((l) => l.length > LIMITS.checklistItem)) {
    errors.checklist = `Each item must be ${LIMITS.checklistItem} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    input: {
      title,
      description,
      priority: values.priority,
      dueDate: values.dueDate || null,
      labels,
      checklist: mergeChecklist(existingChecklist, checklistLines, makeId),
    },
  };
}
