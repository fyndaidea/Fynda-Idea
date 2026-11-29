"use client";

import { useEffect, useState } from "react";
import { directoryView, IDEA_VIEW_COOKIE, IDEA_VIEWS, type DirectoryView } from "@/lib/ideas/directory-options";
import { panelClass } from "@/lib/ui-classes";
import { toast } from "@/lib/toast";

function saveViewCookie(view: DirectoryView) {
  document.cookie = `${IDEA_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

/** How the Ideas page is laid out. Saved in a cookie so the server renders the right view on this browser. */
export function IdeaViewPreference() {
  const [view, setView] = useState<DirectoryView | null>(null);
  useEffect(() => {
    const saved = document.cookie.split("; ").find((part) => part.startsWith(`${IDEA_VIEW_COOKIE}=`))?.split("=")[1];
    setView(directoryView(saved)); // eslint-disable-line react-hooks/set-state-in-effect -- cookies are only readable after mount
  }, []);
  const choose = (next: DirectoryView) => {
    saveViewCookie(next);
    setView(next);
    toast.success("Ideas view saved");
  };
  return (
    <section className={`${panelClass} max-w-2xl p-5 sm:p-6`}>
      <p className="dash-kicker">Ideas page</p>
      <h2 className="mt-1 text-lg font-bold tracking-tight text-[color:var(--foreground)]">View</h2>
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">How ideas are laid out on this browser.</p>
      <fieldset className="mt-5 grid gap-2 sm:grid-cols-2">
        <legend className="sr-only">Ideas view</legend>
        {IDEA_VIEWS.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[color:var(--card-border)] p-3 text-sm font-medium has-[:checked]:border-[color:var(--foreground)]">
            <input type="radio" name="idea-view" className="accent-[color:var(--accent)]" checked={view === option.value} onChange={() => choose(option.value)} />
            {option.label}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
