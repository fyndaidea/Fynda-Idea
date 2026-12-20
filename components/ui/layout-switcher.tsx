"use client";

import { LayoutGrid, List, Rows3, Shapes } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

/** Layouts for every list marked `data-list`; the choice is kept per browser and styled in globals.css. */
const OPTIONS = [
  { id: "showcase", label: "Showcase", icon: Rows3 },
  { id: "cards", label: "Grid view", icon: LayoutGrid },
  { id: "list", label: "List", icon: List },
  { id: "icons", label: "Icon wall", icon: Shapes },
] as const;
const KEY = "fynda:list-layout";
const CHANGED = "fynda:list-layout-changed";

function read() {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}

/** The layout the visitor picked, or "" before they pick one. */
export function useListLayout() {
  return useSyncExternalStore(subscribe, read, () => "");
}

export function LayoutSwitcher({ table = false }: { table?: boolean }) {
  // "" until the visitor picks one: each page then shows its own layout.
  const picked = useSyncExternalStore(subscribe, read, () => "");
  const value = picked || (table ? "list" : "cards");
  useEffect(() => {
    if (picked) document.documentElement.dataset.listLayout = picked;
  }, [picked]);
  return (
    <div role="radiogroup" aria-label="Layout" className="flex gap-1 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          aria-label={label}
          title={label}
          onClick={() => {
            try {
              window.localStorage.setItem(KEY, id);
            } catch {}
            window.dispatchEvent(new Event(CHANGED));
          }}
          className={`grid h-8 w-8 cursor-pointer place-items-center rounded-full transition ${
            value === id ? "bg-[color:var(--foreground)] text-[color:var(--background)]" : "text-[color:var(--foreground)] opacity-60 hover:opacity-100"
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
