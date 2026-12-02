/**
 * @typedef {"todo" | "in_progress" | "done"} ColumnId
 * @typedef {"low" | "medium" | "high"} Priority
 * @typedef {{ id: string, text: string, done: boolean }} ChecklistItem
 * @typedef {{
 *   id: string,
 *   title: string,
 *   description: string,
 *   priority: Priority,
 *   dueDate: string | null,
 *   labels: string[],
 *   checklist: ChecklistItem[],
 *   createdAt: string,
 * }} Task
 * @typedef {{ tasks: Record<string, Task>, columns: Record<ColumnId, string[]> }} Board
 */

export const COLUMN_IDS = ["todo", "in_progress", "done"];

export const COLUMN_TITLES = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export const PRIORITIES = ["low", "medium", "high"];
