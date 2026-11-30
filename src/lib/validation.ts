import { PRIORITIES, type Priority, type TaskInput } from "../types";
import { isValidISODate } from "./date";

export const LIMITS = {
  title: 100,
  description: 500,
  labels: 5,
  label: 20,
} as const;

export interface TaskFormValues {
  title: string;
  description: string;
  priority: string;
  dueDate: string;
  /** Comma separated. */
  labels: string;
}

export type FormErrors = Partial<Record<keyof TaskFormValues, string>>;

export function parseLabels(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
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

export function validateTaskForm(
  values: TaskFormValues,
): { ok: true; input: TaskInput } | { ok: false; errors: FormErrors } {
  const errors: FormErrors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const labels = parseLabels(values.labels);

  if (!title) errors.title = "Title is required.";
  else if (title.length > LIMITS.title) errors.title = `Title must be ${LIMITS.title} characters or fewer.`;

  if (description.length > LIMITS.description) {
    errors.description = `Description must be ${LIMITS.description} characters or fewer.`;
  }

  if (!(PRIORITIES as readonly string[]).includes(values.priority)) {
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

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    input: {
      title,
      description,
      priority: values.priority as Priority,
      dueDate: values.dueDate || null,
      labels,
    },
  };
}
