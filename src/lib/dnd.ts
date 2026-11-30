import { COLUMN_IDS, type BoardState, type ColumnId } from "../types";

export interface DropTarget {
  toColumn: ColumnId;
  /** Insert before this task id; null appends to the end of the column. */
  beforeId: string | null;
}

export function findColumn(columns: BoardState["columns"], taskId: string): ColumnId | null {
  return COLUMN_IDS.find((c) => columns[c].includes(taskId)) ?? null;
}

export function isColumnId(value: string): value is ColumnId {
  return (COLUMN_IDS as readonly string[]).includes(value);
}

/**
 * Turns "task `activeId` was dropped on `overId`" into a column and insert
 * position. `overId` is either another task or a column (dropped on empty space).
 * Dropping a card lower down in its own column places it after the target,
 * which matches how sortable lists behave.
 */
export function resolveDrop(
  columns: BoardState["columns"],
  activeId: string,
  overId: string,
): DropTarget | null {
  const fromColumn = findColumn(columns, activeId);
  if (!fromColumn || activeId === overId) return null;

  if (isColumnId(overId)) return { toColumn: overId, beforeId: null };

  const toColumn = findColumn(columns, overId);
  if (!toColumn) return null;

  if (fromColumn === toColumn) {
    const list = columns[toColumn];
    const activeIndex = list.indexOf(activeId);
    const overIndex = list.indexOf(overId);
    if (activeIndex < overIndex) {
      return { toColumn, beforeId: list[overIndex + 1] ?? null };
    }
  }
  return { toColumn, beforeId: overId };
}
