import { ShimmerBlock } from "@/components/ui/Shimmer";

export function TabShimmer({ label }: { label: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3" aria-busy="true" aria-label={label}>
      {Array.from({ length: 3 }).map((_, i) => (
        <ShimmerBlock key={i} className="h-48 w-full" rounded="rounded-2xl" />
      ))}
    </div>
  );
}

export function TabError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {message}
    </p>
  );
}

/** Large count buttons that pick which list is in focus. */
export function FocusPicker({
  label,
  options,
  activeId,
  onPick,
}: {
  label: string;
  options: Array<{ id: string; name: string; count: number }>;
  activeId: string;
  onPick: (id: string) => void;
}) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1" aria-label={label}>
      {options.map((option) => (
        <li key={option.id} className="min-w-[8.5rem] flex-1">
          <button
            type="button"
            aria-pressed={option.id === activeId}
            onClick={() => onPick(option.id)}
            className={[
              "w-full rounded-2xl border p-4 text-left transition",
              option.id === activeId
                ? "border-[color:var(--accent-border)] bg-[color:var(--accent-muted)]"
                : "border-[color:var(--card-border)] bg-[color:var(--card)] hover:border-[color:var(--foreground)]",
            ].join(" ")}
          >
            <span className="block text-2xl font-bold tabular-nums">{option.count}</span>
            <span className="block truncate text-xs font-semibold text-[color:var(--muted)]">{option.name}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
