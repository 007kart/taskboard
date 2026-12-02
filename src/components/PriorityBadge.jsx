const STYLES = {
  high: "bg-red-100 text-red-800",
  medium: "bg-amber-100 text-amber-900",
  low: "bg-emerald-100 text-emerald-800",
};

const NAMES = { high: "High", medium: "Medium", low: "Low" };

export function PriorityBadge({ priority }) {
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STYLES[priority]}`}>{NAMES[priority]}</span>
  );
}
