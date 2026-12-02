import { useMemo } from "react";
import { todayISO } from "../lib/date";
import { useAppSelector } from "../store/hooks";
import { makeSelectSummary } from "../store/selectors";

export function SummaryStrip() {
  const today = todayISO();
  const selectSummary = useMemo(() => makeSelectSummary(today), [today]);
  const { total, done, overdue, percentDone } = useAppSelector(selectSummary);

  if (total === 0) return null;

  return (
    <p
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600"
      aria-label="Board summary"
    >
      <span>
        <strong className="font-semibold text-slate-900">{total}</strong> {total === 1 ? "task" : "tasks"}
      </span>
      <span>
        <strong className="font-semibold text-slate-900">{percentDone}%</strong> done ({done} of {total})
      </span>
      <span className={overdue > 0 ? "font-semibold text-red-700" : undefined}>{overdue} overdue</span>
    </p>
  );
}
