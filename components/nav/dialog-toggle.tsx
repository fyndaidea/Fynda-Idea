"use client";

import { setOpensInDialog, useOpensInDialog } from "@/lib/dialog-preference";

/** Header switch: on opens items in a dialog, off opens their full page. */
export function DialogToggle() {
  const on = useOpensInDialog();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setOpensInDialog(!on)}
      title={on ? "Items open in a dialog. Turn off to open full pages." : "Items open as full pages. Turn on to open a dialog."}
      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] px-2.5 text-[12.5px] font-medium text-[color:var(--foreground)]"
    >
      <span className="hidden sm:inline">Dialog</span>
      <span className="sr-only sm:hidden">Open items in a dialog</span>
      <span aria-hidden className={`relative h-4 w-7 rounded-full transition ${on ? "bg-[color:var(--accent)]" : "bg-[color:var(--card-border)]"}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}
