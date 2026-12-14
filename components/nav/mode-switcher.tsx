"use client";

import { useEffect, useRef, useState } from "react";
import { ChartColumn, Check, ChevronDown, Eye, Hammer, Megaphone, type LucideIcon } from "lucide-react";
import { MODE_INFO, VIEW_MODES, type ViewMode } from "@/lib/view-mode/modes";
import { setViewMode, useViewMode } from "@/lib/view-mode/store";

const ICONS: Record<ViewMode, LucideIcon> = { view: Eye, builder: Hammer, marketer: Megaphone, analyst: ChartColumn };

/** A new order is read from the top. */
function scrollToTop() {
  document.querySelectorAll("[data-site-scroll], [data-tool-detail-center], .ideas-split-reading").forEach((pane) => pane.scrollTo({ top: 0 }));
}

export function ModeSwitcher() {
  const mode = useViewMode();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const Icon = ICONS[mode];

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${MODE_INFO[mode].label} mode. Change mode`}
        title="Change mode"
        className={`inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-[13px] font-medium transition ${
          mode === "view"
            ? "border-[color:var(--card-border)] text-[color:var(--muted-foreground)] hover:bg-[color:var(--card-muted)] hover:text-[color:var(--foreground)]"
            : "border-[color:var(--accent-border)] bg-[color:var(--accent-muted)] text-[color:var(--accent)]"
        }`}
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">{MODE_INFO[mode].label}</span>
        <ChevronDown className="hidden h-3.5 w-3.5 opacity-70 sm:block" aria-hidden />
      </button>
      {open ? (
        <div
          role="menu"
          aria-label="Mode"
          className="absolute right-0 top-[calc(100%+6px)] z-[60] w-64 rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-1.5 shadow-lg max-sm:-right-24"
        >
          {VIEW_MODES.map((option) => {
            const OptionIcon = ICONS[option];
            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={option === mode}
                onClick={() => {
                  setOpen(false);
                  if (option === mode) return;
                  setViewMode(option);
                  scrollToTop();
                }}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[color:var(--card-muted)]"
              >
                <OptionIcon className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--muted-foreground)]" strokeWidth={1.75} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-[color:var(--foreground)]">{MODE_INFO[option].label} mode</span>
                  <span className="block text-[12px] leading-snug text-[color:var(--muted-foreground)]">{MODE_INFO[option].description}</span>
                </span>
                {option === mode ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--accent)]" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
