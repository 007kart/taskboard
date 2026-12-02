import { PRIORITIES } from "../types";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { clearFilters, setLabelFilter, setPriorityFilter, setSearch } from "../store/filtersSlice";
import { selectAllLabels, selectFilters, selectIsFiltering } from "../store/selectors";

const field =
  "rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

export function FilterBar({ searchRef }) {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const labels = useAppSelector(selectAllLabels);
  const filtering = useAppSelector(selectIsFiltering);

  return (
    <form
      role="search"
      aria-label="Filter tasks"
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => e.preventDefault()}
    >
      <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs font-medium text-slate-600">
        Search
        <input
          ref={searchRef}
          type="search"
          className={field}
          placeholder="Title, description or label"
          value={filters.search}
          onChange={(e) => dispatch(setSearch(e.target.value))}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Priority
        <select
          className={field}
          value={filters.priority}
          onChange={(e) => dispatch(setPriorityFilter(e.target.value))}
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p[0].toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Label
        <select
          className={field}
          value={filters.label}
          onChange={(e) => dispatch(setLabelFilter(e.target.value))}
        >
          <option value="all">All labels</option>
          {labels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </label>

      {filtering && (
        <button
          type="button"
          className="rounded px-2 py-1.5 text-sm font-medium text-blue-700 underline hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          onClick={() => dispatch(clearFilters())}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}
