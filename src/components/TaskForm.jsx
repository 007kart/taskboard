import { useEffect, useId, useRef, useState } from "react";
import { PRIORITIES } from "../types";
import { LIMITS, validateTaskForm } from "../lib/validation";

const input =
  "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 aria-[invalid=true]:border-red-500";

export function TaskForm({ task, columnTitle, onSubmit, onCancel }) {
  const uid = useId();
  const titleRef = useRef(null);
  const [values, setValues] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? "medium",
    dueDate: task?.dueDate ?? "",
    labels: task?.labels.join(", ") ?? "",
    checklist: task?.checklist.map((item) => item.text).join("\n") ?? "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  function handleSubmit(e) {
    e.preventDefault();
    const result = validateTaskForm(values, task?.checklist ?? []);
    if (result.ok) onSubmit(result.input);
    else {
      setErrors(result.errors);
      const first = ["title", "description", "priority", "dueDate", "labels", "checklist"].find(
        (k) => result.errors[k],
      );
      if (first) document.getElementById(`${uid}-${first}`)?.focus();
    }
  }

  const heading = task ? "Edit task" : `New task${columnTitle ? ` in ${columnTitle}` : ""}`;

  const error = (key) =>
    errors[key] ? (
      <p id={`${uid}-${key}-error`} className="mt-1 text-xs text-red-700">
        {errors[key]}
      </p>
    ) : null;
  const describedBy = (key) => (errors[key] ? `${uid}-${key}-error` : undefined);

  return (
    <div
      className="fixed inset-0 z-10 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-heading`}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-t-lg bg-white p-5 shadow-xl sm:rounded-lg"
      >
        <h2 id={`${uid}-heading`} className="text-lg font-semibold">
          {heading}
        </h2>
        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3">
          <div>
            <label htmlFor={`${uid}-title`} className="mb-1 block text-sm font-medium">
              Title
            </label>
            <input
              id={`${uid}-title`}
              ref={titleRef}
              className={input}
              value={values.title}
              onChange={set("title")}
              maxLength={LIMITS.title + 20}
              aria-invalid={!!errors.title}
              aria-describedby={describedBy("title")}
            />
            {error("title")}
          </div>

          <div>
            <label htmlFor={`${uid}-description`} className="mb-1 block text-sm font-medium">
              Description
            </label>
            <textarea
              id={`${uid}-description`}
              rows={3}
              className={input}
              value={values.description}
              onChange={set("description")}
              aria-invalid={!!errors.description}
              aria-describedby={describedBy("description")}
            />
            {error("description")}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${uid}-priority`} className="mb-1 block text-sm font-medium">
                Priority
              </label>
              <select
                id={`${uid}-priority`}
                className={input}
                value={values.priority}
                onChange={set("priority")}
                aria-invalid={!!errors.priority}
                aria-describedby={describedBy("priority")}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p[0].toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
              {error("priority")}
            </div>
            <div>
              <label htmlFor={`${uid}-dueDate`} className="mb-1 block text-sm font-medium">
                Due date
              </label>
              <input
                id={`${uid}-dueDate`}
                type="date"
                className={input}
                value={values.dueDate}
                onChange={set("dueDate")}
                aria-invalid={!!errors.dueDate}
                aria-describedby={describedBy("dueDate")}
              />
              {error("dueDate")}
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-labels`} className="mb-1 block text-sm font-medium">
              Labels
            </label>
            <input
              id={`${uid}-labels`}
              className={input}
              placeholder="bug, frontend"
              value={values.labels}
              onChange={set("labels")}
              aria-invalid={!!errors.labels}
              aria-describedby={describedBy("labels") ?? `${uid}-labels-hint`}
            />
            <p id={`${uid}-labels-hint`} className="mt-1 text-xs text-slate-500">
              Separate labels with commas.
            </p>
            {error("labels")}
          </div>

          <div>
            <label htmlFor={`${uid}-checklist`} className="mb-1 block text-sm font-medium">
              Checklist
            </label>
            <textarea
              id={`${uid}-checklist`}
              rows={3}
              className={input}
              placeholder={"Write the draft\nGet it reviewed"}
              value={values.checklist}
              onChange={set("checklist")}
              aria-invalid={!!errors.checklist}
              aria-describedby={describedBy("checklist") ?? `${uid}-checklist-hint`}
            />
            <p id={`${uid}-checklist-hint`} className="mt-1 text-xs text-slate-500">
              One item per line, up to {LIMITS.checklist}. Tick items off on the card.
            </p>
            {error("checklist")}
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            >
              {task ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
