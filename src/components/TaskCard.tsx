import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { COLUMN_IDS, COLUMN_TITLES, type ColumnId, type Task } from "../types";
import { formatDueDate } from "../lib/date";
import { PriorityBadge } from "./PriorityBadge";

interface Props {
  task: Task;
  column: ColumnId;
  overdue: boolean;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, column: ColumnId) => void;
}

const button =
  "rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

export function TaskCardView({
  task,
  column,
  overdue,
  onEdit,
  onDelete,
  onMove,
  dragHandle,
}: Props & { dragHandle?: React.ReactNode }) {
  const [confirming, setConfirming] = useState(false);
  const index = COLUMN_IDS.indexOf(column);
  const previous = COLUMN_IDS[index - 1];
  const next = COLUMN_IDS[index + 1];

  return (
    <article
      aria-label={task.title}
      className={`rounded-md border bg-white p-3 shadow-sm ${
        overdue ? "border-red-300 ring-1 ring-red-200" : "border-slate-200"
      }`}
    >
      <div className="flex items-start gap-2">
        {dragHandle}
        <h3 className="min-w-0 flex-1 break-words text-sm font-semibold">{task.title}</h3>
        <PriorityBadge priority={task.priority} />
      </div>

      {task.description && (
        <p className="mt-1.5 whitespace-pre-line break-words text-sm text-slate-600">
          {task.description}
        </p>
      )}

      {(task.labels.length > 0 || task.dueDate) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {task.labels.map((label) => (
            <span key={label} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">
              {label}
            </span>
          ))}
          {task.dueDate && (
            <span
              className={`ml-auto text-xs ${overdue ? "font-semibold text-red-700" : "text-slate-500"}`}
            >
              {overdue ? "Overdue: " : "Due "}
              {formatDueDate(task.dueDate)}
            </span>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {previous && (
          <button
            type="button"
            className={button}
            aria-label={`Move "${task.title}" to ${COLUMN_TITLES[previous]}`}
            onClick={() => onMove(task.id, previous)}
          >
            &larr; {COLUMN_TITLES[previous]}
          </button>
        )}
        {next && (
          <button
            type="button"
            className={button}
            aria-label={`Move "${task.title}" to ${COLUMN_TITLES[next]}`}
            onClick={() => onMove(task.id, next)}
          >
            {COLUMN_TITLES[next]} &rarr;
          </button>
        )}
        <button
          type="button"
          className={`${button} ml-auto`}
          aria-label={`Edit "${task.title}"`}
          onClick={() => onEdit(task)}
        >
          Edit
        </button>
        {confirming ? (
          <span className="flex items-center gap-1.5" role="group" aria-label="Confirm delete">
            <button
              type="button"
              className="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
              aria-label={`Confirm delete "${task.title}"`}
              onClick={() => onDelete(task.id)}
            >
              Delete
            </button>
            <button type="button" className={button} onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            className={button}
            aria-label={`Delete "${task.title}"`}
            onClick={() => setConfirming(true)}
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
}

export function TaskCard(props: Props) {
  const { task } = props;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, data: { type: "task" } });

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="mt-0.5 cursor-grab touch-none rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600 active:cursor-grabbing"
      aria-label={`Drag "${task.title}"`}
      {...attributes}
      {...listeners}
    >
      <span aria-hidden="true">&#8942;&#8942;</span>
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "opacity-40" : undefined}
    >
      <TaskCardView {...props} dragHandle={handle} />
    </div>
  );
}
