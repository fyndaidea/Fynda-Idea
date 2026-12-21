import { opensInDialog } from "@/lib/dialog-preference";
import { forget, recall, remember } from "@/lib/reload-memory";
import { useSyncExternalStore } from "react";

/**
 * Which directory entries the slide-in sheet is showing (as "kind/slug"), newest last. The sheet is plain client state: opening it
 * never changes the URL or the router, so nothing about the page behind it moves.
 */
let stack: readonly string[] = [];
const listeners = new Set<() => void>();

function set(next: readonly string[]) {
  stack = next;
  if (next.length) remember("entry-sheet", next);
  else forget("entry-sheet");
  listeners.forEach((listener) => listener());
}

export function openEntrySheet(key: string) {
  if (!opensInDialog()) return window.location.assign(`/${key}`);
  if (stack[stack.length - 1] === key) return;
  set([...stack, key]);
}

/** Back to the previous entry in the sheet. */
export function popEntrySheet() {
  set(stack.slice(0, -1));
}

/** Reopens what was showing when the page was refreshed. */
export function restoreEntrySheet() {
  const saved = recall<string[]>("entry-sheet");
  if (saved?.length && !stack.length && opensInDialog()) set(saved);
}

export function closeEntrySheet() {
  set([]);
}

export function useEntrySheetStack() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => stack,
    () => stack
  );
}
