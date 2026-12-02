import { COLUMN_IDS } from "../types";

export function findColumn(columns, taskId) {
  return COLUMN_IDS.find((c) => columns[c].includes(taskId)) ?? null;
}

export function isColumnId(value) {
  return COLUMN_IDS.includes(value);
}

/**
 * Turns "task `activeId` was dropped on `overId`" into a column and insert
 * position. `overId` is either another task or a column (dropped on empty space).
 * Dropping a card lower down in its own column places it after the target,
 * which matches how sortable lists behave.
 */
export function resolveDrop(columns, activeId, overId) {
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
