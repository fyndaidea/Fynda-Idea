"use client";

import { RotateCw } from "lucide-react";

/** Reloads the page, for anything that changed since it was opened. */
export function RefreshButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      aria-label="Refresh"
      title="Refresh"
      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[color:var(--card-border)] text-[color:var(--foreground)] transition hover:bg-[color:var(--card-muted)]"
    >
      <RotateCw className="h-4 w-4" strokeWidth={2} aria-hidden />
    </button>
  );
}
