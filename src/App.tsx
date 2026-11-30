import { useState } from "react";
import { COLUMN_TITLES, type ColumnId, type Task, type TaskInput } from "./types";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { addTask, updateTask } from "./store/boardSlice";
import { dismissNotice } from "./store/uiSlice";
import { selectNotice } from "./store/selectors";
import { Board } from "./components/Board";
import { FilterBar } from "./components/FilterBar";
import { TaskForm } from "./components/TaskForm";

type FormState = { mode: "create"; column: ColumnId } | { mode: "edit"; task: Task } | null;

export default function App() {
  const dispatch = useAppDispatch();
  const notice = useAppSelector(selectNotice);
  const [form, setForm] = useState<FormState>(null);

  function handleSubmit(input: TaskInput) {
    if (form?.mode === "create") dispatch(addTask(input, form.column));
    else if (form?.mode === "edit") dispatch(updateTask({ id: form.task.id, changes: input }));
    setForm(null);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-5 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">TaskBoard</h1>
        <button
          type="button"
          onClick={() => setForm({ mode: "create", column: "todo" })}
          className="rounded bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
        >
          New task
        </button>
      </header>

      {notice && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => dispatch(dismissNotice())}
            className="font-medium underline focus-visible:outline-2 focus-visible:outline-amber-700"
          >
            Dismiss
          </button>
        </div>
      )}

      <FilterBar />

      <main>
        <Board
          onAdd={(column) => setForm({ mode: "create", column })}
          onEdit={(task) => setForm({ mode: "edit", task })}
        />
      </main>

      {form && (
        <TaskForm
          key={form.mode === "edit" ? form.task.id : `new-${form.column}`}
          task={form.mode === "edit" ? form.task : undefined}
          columnTitle={form.mode === "create" ? COLUMN_TITLES[form.column] : undefined}
          onSubmit={handleSubmit}
          onCancel={() => setForm(null)}
        />
      )}
    </div>
  );
}
