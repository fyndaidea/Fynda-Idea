"use client";

import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { isViewMode, type ViewMode } from "./modes";

// Nothing is kept in the browser: the lasting choice is on the account, as for the menu layout.
let saved: ViewMode = "view";
/** What was last picked here, which outranks an account that has not caught up. */
let picked: ViewMode | null = null;
let watching = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function apply(value: unknown) {
  const mode = isViewMode(value) ? value : "view";
  if (mode === saved) return;
  saved = mode;
  notify();
}

function watchAccount() {
  if (watching) return;
  watching = true;
  try {
    const supabase = createClient();
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        picked = null;
        saved = "view";
        notify();
      } else {
        apply(session?.user?.user_metadata?.view_mode);
      }
    });
    void supabase.auth.getUser().then(({ data }) => apply(data.user?.user_metadata?.view_mode)).catch(() => {});
  } catch {
    // Accounts are not set up here: the standard layout stays the default.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  watchAccount();
  return () => {
    listeners.delete(listener);
  };
}

export function setViewMode(mode: ViewMode) {
  picked = mode;
  notify();
  // Kept on the account when signed in; a visitor's choice lasts for the visit.
  try {
    void createClient().auth.updateUser({ data: { view_mode: mode } }).catch(() => {});
  } catch {
    // Accounts are not set up here.
  }
}

export function useViewMode(): ViewMode {
  return useSyncExternalStore(subscribe, () => picked ?? saved, () => "view");
}
