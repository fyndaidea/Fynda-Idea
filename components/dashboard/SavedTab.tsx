"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { DirectoryToolbar } from "@/components/ui/directory-toolbar";
import Link from "next/link";
import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { TabError, TabShimmer } from "@/components/dashboard/states";
import { useDashboardData } from "@/components/dashboard/useDashboardData";
import { inputClass, panelClass } from "@/lib/ui-classes";

/** Saved items in the same focused, numbered layout as buckets. */
export function SavedTab() {
  const { favorites, loading, error } = useDashboardData();
  const [query, setQuery] = useState("");

  if (loading) return <TabShimmer label="Loading saved ideas" />;
  if (error) return <TabError message={error} />;

  const needle = query.trim().toLowerCase();
  const items = favorites
    .filter((f) => !needle || `${f.item_title} ${f.item_subtitle ?? ""}`.toLowerCase().includes(needle))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="space-y-5">
      <section className={`${panelClass} p-5 sm:p-8`}>
        <p className="dash-kicker">In focus</p>
        <h2 className="mb-4 mt-1 text-2xl font-bold tracking-tight">Saved ideas</h2>
        <DirectoryToolbar search={query} onSearch={setQuery} placeholder="Search saved ideas" shown={items.length} noun={["item", "items"]} />

        {items.length === 0 ? (
          <EmptyState>
            {needle ? "Nothing matches your search." : "Nothing saved here yet."}{" "}
            <Link href="/ideas" className="font-semibold text-[color:var(--accent)] hover:underline">
              Start exploring
            </Link>
          </EmptyState>
        ) : (
          <ol data-list className="mt-4 divide-y divide-[color:var(--card-border)]">
            {items.map((item, index) => {
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-4 py-4">
                  <span className="w-6 text-xl font-bold tabular-nums text-[color:var(--muted-2)]">{index + 1}</span>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card-muted)] text-[color:var(--muted)]">
                    <Lightbulb className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 basis-40">
                    <Link href={`/ideas/${encodeURIComponent(item.item_id)}`} className="text-sm font-semibold hover:text-[color:var(--accent)]">
                      {item.item_title}
                    </Link>
                    <p className="text-xs text-[color:var(--muted)]">
                      {item.item_subtitle ?? "Idea"}
                    </p>
                  </div>
                  <time dateTime={item.created_at} className="text-xs text-[color:var(--muted)]">
                    Saved {new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
