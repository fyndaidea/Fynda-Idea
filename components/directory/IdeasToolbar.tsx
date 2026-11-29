"use client";

import { ArrowDownWideNarrow, Check, Maximize2, Minimize2, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { IdeaBucketFilter } from "./IdeaBuckets";
import { IDEA_SORTS, type DirectoryOptions } from "@/lib/ideas/directory-options";

export function IdeasToolbar({ options, total, signedIn, fullscreen, onToggleFullscreen, onChange, compact = false }: { compact?: boolean; options: DirectoryOptions; total: number; signedIn: boolean; fullscreen: boolean; onToggleFullscreen: () => void; onChange: (patch: Partial<DirectoryOptions>) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const group = useId();
  const count = Number(Boolean(options.bucket)) + Number(options.saved) + Number(options.featured);
  useEffect(() => {
    const close = (event: Event) => {
      if (event.type === "keydown" && (event as KeyboardEvent).key !== "Escape") return;
      root.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(detail => {
        // Only the dropdown itself counts as inside: the rest of the toolbar row closes it too.
        if (event.type !== "keydown" && detail.contains(event.target as Node)) return;
        detail.open = false;
        if (event.type === "keydown") detail.querySelector("summary")?.focus();
      });
    };
    // Capture phase, so content that stops propagation cannot swallow the click. focusin covers keyboard users leaving the panel.
    const events = ["pointerdown", "focusin", "keydown"] as const;
    events.forEach(type => document.addEventListener(type, close, true));
    return () => events.forEach(type => document.removeEventListener(type, close, true));
  }, []);
  const closeMenu = (target: HTMLElement) => { const detail = target.closest("details"); if (detail) { detail.open = false; detail.querySelector("summary")?.focus(); } };
  return <div ref={root} className={compact ? "ideas-toolbar ideas-toolbar--icons" : "ideas-toolbar"}>
    <span className="ideas-count" aria-live="polite"><strong>{total.toLocaleString()}</strong> {total === 1 ? "idea" : "ideas"}</span>
    <details className="ideas-control-popover" name={`${group}-tools`}>
      <summary className="ideas-tool-button" aria-label="Filter" title="Filter"><SlidersHorizontal size={15} aria-hidden /> {compact ? null : "Filter"} {count ? <span className="ideas-filter-count">{count}</span> : null}</summary>
      <div className="ideas-filter-panel">
        <div className="ideas-panel-title"><strong>Filter ideas</strong><button type="button" onClick={() => onChange({ bucket: "", saved: false, featured: false })}>Reset</button></div>
        <label className="ideas-check"><input type="checkbox" checked={options.saved} disabled={!signedIn} onChange={event => onChange({ saved: event.target.checked })} /> Favorites only</label>
        <label className="ideas-check"><input type="checkbox" checked={options.featured} onChange={event => onChange({ featured: event.target.checked })} /> Featured only</label>
        {signedIn ? <IdeaBucketFilter value={options.bucket} onChange={bucket => onChange({ bucket })} /> : <p className="ideas-filter-help">Sign in to filter by favorites or use buckets.</p>}
      </div>
    </details>
    <details className="ideas-control-popover" name={`${group}-tools`}>
      <summary className="ideas-tool-button" aria-label={`Sort: ${IDEA_SORTS.find(sort => sort.value === options.sort)?.label}`} title={`Sort: ${IDEA_SORTS.find(sort => sort.value === options.sort)?.label}`}><ArrowDownWideNarrow size={15} aria-hidden />{compact ? null : <span>{IDEA_SORTS.find(sort => sort.value === options.sort)?.label}</span>}</summary>
      <fieldset className="ideas-sort-panel"><legend className="sr-only">Sort ideas</legend><p className="ideas-filter-group">Sort by</p>{IDEA_SORTS.map(sort => <label className="ideas-radio" key={sort.value}>
        <input type="radio" name={`${group}-sort`} checked={options.sort === sort.value} onChange={event => { onChange({ sort: sort.value }); closeMenu(event.currentTarget); }} /><span>{sort.label}</span>{options.sort === sort.value ? <Check size={14} aria-hidden /> : null}
      </label>)}<p className="ideas-filter-help">Favorites appear first in every sort.</p></fieldset>
    </details>
    <button type="button" className="ideas-fullscreen-button" aria-label={fullscreen ? "Exit full screen" : "Full screen"} title={fullscreen ? "Exit full screen" : "Full screen"} aria-pressed={fullscreen} onClick={onToggleFullscreen}>
      {fullscreen ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
    </button>
    {count ? <button type="button" className="ideas-clear-filters" aria-label="Clear filters" title="Clear filters" onClick={() => onChange({ bucket: "", saved: false, featured: false })}><X size={16} aria-hidden /></button> : null}
  </div>;
}
