import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { restoreTasks } from "../store/boardSlice";
import { clearUndo } from "../store/uiSlice";
import { selectUndo } from "../store/selectors";

export const UNDO_TIMEOUT_MS = 8000;

/** Shows what was just deleted with an Undo button; disappears on its own after a few seconds. */
export function UndoToast() {
  const dispatch = useAppDispatch();
  const undo = useAppSelector(selectUndo);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = setTimeout(() => dispatch(clearUndo()), UNDO_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [undo, dispatch]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4"
    >
      {undo && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-md bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">
          <span>{undo.label}</span>
          <button
            type="button"
            className="rounded px-1 font-semibold text-sky-300 underline hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            onClick={() => {
              dispatch(restoreTasks(undo.items));
              dispatch(clearUndo());
            }}
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
