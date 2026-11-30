export const COLUMN_IDS = ["todo", "in_progress", "done"] as const;
export type ColumnId = (typeof COLUMN_IDS)[number];

export const COLUMN_TITLES: Record<ColumnId, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  /** Calendar date as YYYY-MM-DD, or null when there is no deadline. */
  dueDate: string | null;
  labels: string[];
  createdAt: string;
}

export type TaskInput = Omit<Task, "id" | "createdAt">;

export interface BoardState {
  tasks: Record<string, Task>;
  columns: Record<ColumnId, string[]>;
}

export interface FiltersState {
  search: string;
  priority: Priority | "all";
  label: string | "all";
}

export interface UiState {
  notice: string | null;
}
