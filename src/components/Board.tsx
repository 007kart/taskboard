import { useCallback, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { COLUMN_IDS, type ColumnId, type Task } from "../types";
import { todayISO } from "../lib/date";
import { findColumn, resolveDrop } from "../lib/dnd";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { deleteTask, moveTask } from "../store/boardSlice";
import {
  isOverdue,
  selectBoard,
  selectIsFiltering,
  selectTotalByColumn,
  selectVisibleByColumn,
} from "../store/selectors";
import { Column } from "./Column";
import { TaskCardView } from "./TaskCard";

interface Props {
  onAdd: (column: ColumnId) => void;
  onEdit: (task: Task) => void;
}

export function Board({ onAdd, onEdit }: Props) {
  const dispatch = useAppDispatch();
  const board = useAppSelector(selectBoard);
  const visible = useAppSelector(selectVisibleByColumn);
  const totals = useAppSelector(selectTotalByColumn);
  const filtering = useAppSelector(selectIsFiltering);
  const [activeId, setActiveId] = useState<string | null>(null);
  const today = todayISO();

  // Left/Right jump to the neighbouring column (the stock sortable getter can
  // get stuck on the current column), Up/Down reorder within the list.
  const keyboardCoordinates = useCallback<KeyboardCoordinateGetter>((event, args) => {
    if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
      event.preventDefault();
      const { active, droppableRects } = args.context;
      const current = active ? findColumn(board.columns, String(active.id)) : null;
      if (!current) return undefined;
      const step = event.code === "ArrowRight" ? 1 : -1;
      const target = COLUMN_IDS[COLUMN_IDS.indexOf(current) + step];
      const rect = target ? droppableRects.get(target) : undefined;
      return rect ? { x: rect.left, y: rect.top } : undefined;
    }
    return sortableKeyboardCoordinates(event, args);
  }, [board.columns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );

  const activeTask = activeId ? board.tasks[activeId] : undefined;
  const activeColumn = activeId ? findColumn(board.columns, activeId) : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    if (!event.over) return;
    const target = resolveDrop(board.columns, String(event.active.id), String(event.over.id));
    if (target) dispatch(moveTask({ id: String(event.active.id), ...target }));
  }

  const handleDelete = (id: string) => dispatch(deleteTask(id));
  const handleMove = (id: string, column: ColumnId) =>
    dispatch(moveTask({ id, toColumn: column, beforeId: null }));

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMN_IDS.map((id) => (
          <Column
            key={id}
            id={id}
            tasks={visible[id]}
            total={totals[id]}
            filtering={filtering}
            today={today}
            onAdd={onAdd}
            onEdit={onEdit}
            onDelete={handleDelete}
            onMove={handleMove}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && activeColumn ? (
          <div className="rotate-1 shadow-lg">
            <TaskCardView
              task={activeTask}
              column={activeColumn}
              overdue={isOverdue(activeTask, activeColumn, today)}
              onEdit={() => {}}
              onDelete={() => {}}
              onMove={() => {}}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
