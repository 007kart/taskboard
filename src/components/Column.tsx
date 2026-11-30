import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { COLUMN_TITLES, type ColumnId, type Task } from "../types";
import { isOverdue } from "../store/selectors";
import { TaskCard } from "./TaskCard";

interface Props {
  id: ColumnId;
  tasks: Task[];
  total: number;
  filtering: boolean;
  today: string;
  onAdd: (column: ColumnId) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, column: ColumnId) => void;
}

export function Column({ id, tasks, total, filtering, today, onAdd, onEdit, onDelete, onMove }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id, data: { type: "column" } });
  const headingId = `column-${id}`;

  let empty: string | null = null;
  if (tasks.length === 0) {
    empty = filtering && total > 0 ? "No tasks match your filters." : "No tasks here yet.";
  }

  return (
    <section
      aria-labelledby={headingId}
      className={`flex min-h-48 flex-col rounded-lg border bg-slate-50 p-3 ${
        isOver ? "border-blue-400 bg-blue-50" : "border-slate-200"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          {COLUMN_TITLES[id]}{" "}
          <span
            className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium normal-case text-slate-700"
            aria-label={filtering ? `${tasks.length} of ${total} tasks` : `${total} tasks`}
          >
            {filtering ? `${tasks.length} of ${total}` : total}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => onAdd(id)}
          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
          aria-label={`Add task to ${COLUMN_TITLES[id]}`}
        >
          + Add
        </button>
      </div>

      <div ref={setNodeRef} className="flex flex-1 flex-col gap-2">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              column={id}
              overdue={isOverdue(task, id, today)}
              onEdit={onEdit}
              onDelete={onDelete}
              onMove={onMove}
            />
          ))}
        </SortableContext>
        {empty && <p className="py-6 text-center text-sm text-slate-500">{empty}</p>}
      </div>
    </section>
  );
}
