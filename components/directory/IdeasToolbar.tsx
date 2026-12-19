"use client";

import { Columns2, LayoutGrid, List, Maximize2, Minimize2, Table2 } from "lucide-react";
import { FilterSelect } from "@/components/ui/directory-controls";
import { DirectoryToolbar } from "@/components/ui/directory-toolbar";
import { IDEA_SORTS, IDEA_VIEWS, type DirectoryOptions, type DirectoryView } from "@/lib/ideas/directory-options";
import { IdeaBucketFilter } from "./IdeaBuckets";

const ICONS: Record<DirectoryView, typeof List> = { grid: LayoutGrid, list: List, table: Table2, split: Columns2 };
const CHECK = "flex h-10 cursor-pointer items-center justify-between gap-3 px-2 text-[13px] text-[color:var(--foreground)]";

/** The same list toolbar as every Fynda page, wired to the idea directory's search, sort, filters and views. */
export function IdeasToolbar({ options, total, signedIn, fullscreen, onToggleFullscreen, onChange }: { options: DirectoryOptions; total: number; signedIn: boolean; fullscreen: boolean; onToggleFullscreen: () => void; onChange: (patch: Partial<DirectoryOptions>) => void }) {
  const active = Number(Boolean(options.bucket)) + Number(options.saved) + Number(options.featured);
  return (
    <DirectoryToolbar
      search={options.q}
      onSearch={(q) => onChange({ q })}
      placeholder="Search ideas…"
      sort={{
        value: options.sort,
        options: IDEA_SORTS.map((sort) => ({ id: sort.value, label: sort.label })),
        onChange: (value) => onChange({ sort: value as DirectoryOptions["sort"] }),
      }}
      filters={{
        count: active,
        onClear: () => onChange({ bucket: "", saved: false, featured: false }),
        children: (
          <>
            <label className={CHECK}>
              Favorites only
              <input type="checkbox" checked={options.saved} disabled={!signedIn} onChange={(event) => onChange({ saved: event.target.checked })} />
            </label>
            <label className={CHECK}>
              Featured only
              <input type="checkbox" checked={options.featured} onChange={(event) => onChange({ featured: event.target.checked })} />
            </label>
            {signedIn ? (
              <IdeaBucketFilter value={options.bucket} onChange={(bucket) => onChange({ bucket })} />
            ) : (
              <p className="px-2 text-[12px] text-[color:var(--muted)]">Sign in to filter by favorites or use buckets.</p>
            )}
          </>
        ),
      }}
      view={
        <div className="flex gap-1 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] p-1">
          {IDEA_VIEWS.map((view) => {
            const Icon = ICONS[view.value];
            return (
              <button
                key={view.value}
                type="button"
                aria-pressed={options.view === view.value}
                aria-label={view.label}
                title={view.label}
                onClick={() => onChange({ view: view.value })}
                className={`grid h-8 w-8 cursor-pointer place-items-center rounded-full transition ${options.view === view.value ? "bg-[color:var(--foreground)] text-[color:var(--background)]" : "opacity-60 hover:opacity-100"}`}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </button>
            );
          })}
          <button
            type="button"
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
            title={fullscreen ? "Exit full screen" : "Full screen"}
            aria-pressed={fullscreen}
            onClick={onToggleFullscreen}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full opacity-60 transition hover:opacity-100"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      }
      count={`${total.toLocaleString("en-US")} ${total === 1 ? "idea" : "ideas"}`}
    />
  );
}
