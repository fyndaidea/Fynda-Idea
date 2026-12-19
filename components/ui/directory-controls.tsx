"use client";

import type { LucideIcon } from "lucide-react";
import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Shared toolbar controls for directory pages. */
const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");
export const CONTROL =
  "h-10 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] text-[13px] text-[color:var(--foreground)] outline-none focus:border-[color:var(--accent)]";

export function FilterSelect({
  label,
  value,
  onChange,
  active = false,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Highlights the control while it narrows the results. */
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(CONTROL, "max-w-full cursor-pointer px-3", active && "border-[color:var(--accent-border)] bg-[color:var(--accent-muted)] font-semibold")}
    >
      {children}
    </select>
  );
}

/**
 * A "Filters" button that holds the filter controls in a panel, so they fit beside the search box.
 * The toolbar around it should be `relative`: on narrow screens the panel spans that row.
 */
export function FilterPopover({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(CONTROL, "inline-flex cursor-pointer items-center gap-2 px-4", count > 0 && "border-[color:var(--accent-border)] bg-[color:var(--accent-muted)] font-semibold")}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
        Filters
        {count > 0 ? (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[color:var(--foreground)] px-1 text-[11px] tabular-nums text-[color:var(--background)]">{count}</span>
        ) : null}
      </button>
      {open ? (
        <div
          id={panelId}
          role="group"
          aria-label="Filters"
          className="absolute right-0 top-[calc(100%+8px)] z-40 grid w-full gap-2 rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-3 shadow-xl sm:w-64 [&>select]:w-full"
        >
          {children}
          {count > 0 ? <ClearFilters onClick={onClear} /> : null}
        </div>
      ) : null}
    </div>
  );
}

export function ClearFilters({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-10 cursor-pointer items-center gap-1 px-2 text-[13px] font-semibold text-[color:var(--accent)] hover:underline"
    >
      <X className="h-3.5 w-3.5" aria-hidden />
      Clear filters
    </button>
  );
}

/** Icon-only layout buttons; the name appears in a tooltip on hover or keyboard focus. */
export function ViewSwitcher<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { id: T; label: string; icon: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
}) {
  // One value for the whole group, so two labels can never show at once.
  const [tip, setTip] = useState<T | null>(null);
  const hide = () => setTip(null);

  return (
    <div role="radiogroup" aria-label="Layout" className="flex gap-1 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] p-1">
      {options.map(({ id, label, icon: Icon }) => (
        <span key={id} className="relative inline-flex" onPointerEnter={() => setTip(id)} onPointerLeave={hide}>
          <button
            type="button"
            role="radio"
            aria-checked={value === id}
            aria-label={label}
            onClick={() => onChange(id)}
            // Keyboard focus only: a mouse click leaves focus behind, which must not pin the label.
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setTip(id)}
            onBlur={hide}
            onKeyDown={(e) => e.key === "Escape" && hide()}
            className={cn(
              "grid h-8 w-8 cursor-pointer place-items-center rounded-full transition",
              value === id
                ? "bg-[color:var(--foreground)] text-[color:var(--background)]"
                : "text-[color:var(--muted)] hover:bg-[color:var(--card-muted)] hover:text-[color:var(--foreground)]"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </button>
          <span
            role="tooltip"
            className={cn(
              "pointer-events-none absolute right-1/2 top-[calc(100%+10px)] z-30 translate-x-1/2 whitespace-nowrap rounded-md bg-[color:var(--foreground)] px-2 py-1 text-[11px] font-medium text-[color:var(--background)] shadow-md transition-opacity",
              tip === id ? "opacity-100" : "opacity-0"
            )}
          >
            {label}
          </span>
        </span>
      ))}
    </div>
  );
}
