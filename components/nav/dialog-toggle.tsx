"use client";

import { AppWindow } from "lucide-react";
import { setOpensInDialog, useOpensInDialog } from "@/lib/dialog-preference";

/** Header switch: on opens items in a dialog, off opens their full page. */
export function DialogToggle() {
  const on = useOpensInDialog();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Open in dialog"
      data-tip={on ? "Open in dialog: on" : "Open in dialog: off"}
      onClick={() => setOpensInDialog(!on)}
      className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
        on
          ? "border-[color:var(--accent)] text-[color:var(--accent)]"
          : "border-[color:var(--card-border)] text-[color:var(--foreground)] hover:bg-[color:var(--card-muted)]"
      }`}
    >
      <AppWindow className="h-4 w-4" strokeWidth={2} aria-hidden />
    </button>
  );
}
