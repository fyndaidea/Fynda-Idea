"use client";

import { Search, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { useFavoritesContext } from "@/components/favorites/FavoritesProvider";
import { IdeaCard, IdeaCardSkeleton } from "@/components/directory/IdeaCard";
import { IdeaBuckets } from "@/components/directory/IdeaBuckets";
import type { IdeaStageCounts } from "@/lib/ideas/progress";
import { useSearchParams } from "next/navigation";
import { parseDirectoryOptions, compareDirectoryIdeas, type DirectoryOptions } from "@/lib/ideas/directory-options";
import type { StageSnapshot } from "@/lib/ideas/effective-stages";
import type { IdeaCategoryOption } from "./IdeaSectionEditor";
import { IdeasSplitView } from "./IdeasSplitView";
import { IdeasTable } from "./IdeasTable";
import { IdeasToolbar } from "./IdeasToolbar";
import { IdeaStageSeedContext } from "./IdeaStatusControl";
import "./ideas-browser.css";
import type { Idea } from "@/lib/db/ideas-db";

const PAGE_SIZE = 24;

export function IdeasHubBrowser({
  initialIdeas,
  initialTotal,
  initialPage = 1,
  initialQuery = "",
  initialUserId = null,
  initialStages,
  initialStageCounts,
  initialError,
  canEdit = false,
  categories = [],
}: {
  initialIdeas: Idea[];
  initialTotal: number;
  initialPage?: number;
  initialQuery?: string;
  initialUserId?: string | null;
  initialStages?: StageSnapshot;
  initialStageCounts?: IdeaStageCounts;
  initialError?: string;
  canEdit?: boolean;
  categories?: IdeaCategoryOption[];
}) {
  const searchParams = useSearchParams();
  const options = parseDirectoryOptions(new URLSearchParams(searchParams.toString()));
  const { q: query, page, sort, stage, saved, featured, view, idea } = options;
  const change = (patch: Partial<DirectoryOptions>) => {
    const next = { ...options, ...patch };
    const keepsPage = Object.keys(patch).every(key => key === "view" || key === "idea" || key === "page");
    if (patch.page == null) next.page = keepsPage ? page : 1;
    if (next.view !== "split" || !keepsPage) next.idea = next.view === "split" && patch.idea ? patch.idea : "";
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === "" || value === false || (key === "page" && value === 1) || (key === "view" && value === "split") || (key === "sort" && value === "updated")) params.delete(key);
      else params.set(key, value === true ? "1" : String(value));
    }
    window.history.replaceState(null, "", `${window.location.pathname}${params.size ? `?${params}` : ""}`);
  };
  const [stages, setStages] = useState<{ userId: string | null; data?: StageSnapshot }>({ userId: initialUserId, data: initialStages });
  const [stageRevision, setStageRevision] = useState(0);
  const [stageCounts, setStageCounts] = useState({ userId: initialUserId, counts: initialStageCounts });
  const loadedStageRevision = useRef(0);
  const [ideas, setIdeas] = useState(initialIdeas);
  const [total, setTotal] = useState(initialTotal);
  const [isPending, startTransition] = useTransition();
  const [fetching, setFetching] = useState(false);
  const { ready, isFavorite, revision, userId } = useFavoritesContext();
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [retry, setRetry] = useState(0);
  const [loadedKey, setLoadedKey] = useState(() => JSON.stringify([initialQuery, initialPage, initialUserId, sort, stage, saved, featured]));
  const loadedRevision = useRef(0);
  const pageSize = PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const requestKey = JSON.stringify([query, safePage, userId, sort, stage, saved, featured]);
  const navigationPending = requestKey !== loadedKey;
  const gridRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [covered, setCovered] = useState(false);
  const positions = useRef(new Map<string, { x: number; y: number }>());
  const visibleIdeas = useMemo(() => [...ideas].sort((a, b) =>
    Number(isFavorite(b.slug)) - Number(isFavorite(a.slug)) ||
    compareDirectoryIdeas(a, b, sort)
  ), [ideas, isFavorite, sort]);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === workspaceRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (!covered) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setCovered(false); };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [covered]);

  const toggleFullscreen = () => {
    const node = workspaceRef.current;
    if (!node) return;
    if (document.fullscreenElement === node) {
      void document.exitFullscreen();
      return;
    }
    if (covered) {
      setCovered(false);
      return;
    }
    if (typeof node.requestFullscreen === "function") {
      void node.requestFullscreen().catch(() => setCovered(true));
      return;
    }
    setCovered(true);
  };

  const replaceIdea = (next: Idea) => setIdeas((current) => current.map((item) => item.id === next.id ? next : item));

  useEffect(() => {
    resultsRef.current?.scrollTo(0, 0);
    gridRef.current?.querySelector<HTMLElement>(".ideas-table-wrap, .ideas-split-list")?.scrollTo(0, 0);
  }, [loadedKey]);

  useEffect(() => {
    const update = (event: Event) => { if ((event as CustomEvent).detail?.userId === userId) setStageRevision(value => value + 1); };
    window.addEventListener("idea-stage-saved", update);
    return () => window.removeEventListener("idea-stage-saved", update);
  }, [userId]);

  useLayoutEffect(() => {
    const nodes = gridRef.current?.querySelectorAll<HTMLElement>("[data-idea-id]");
    const next = new Map<string, { x: number; y: number }>();
    nodes?.forEach((node) => {
      const id = node.dataset.ideaId!;
      const position = { x: node.offsetLeft, y: node.offsetTop };
      const previous = positions.current.get(id);
      next.set(id, position);
      if (previous && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const dx = previous.x - position.x;
        const dy = previous.y - position.y;
        if (dx || dy) {
          node.getAnimations().forEach((animation) => animation.cancel());
          node.animate([
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: "translate(0, 0)" },
          ], { duration: 300, easing: "cubic-bezier(0.2, 0, 0, 1)" });
        }
      }
    });
    positions.current = next;
  }, [visibleIdeas, navigationPending, view]);

  useEffect(() => {
    if (!ready || (requestKey === loadedKey && revision === loadedRevision.current && stageRevision === loadedStageRevision.current && retry === 0)) return;
    const controller = new AbortController();
    const handle = window.setTimeout(async () => {
      setFetching(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        params.set("page", String(safePage));
        params.set("pageSize", String(pageSize));
        params.set("favoritesFirst", "1");
        params.set("sort", sort);
        if (stage) params.set("stage", stage);
        if (saved) params.set("saved", "1");
        if (featured) params.set("featured", "1");
        const res = await fetch(`/api/ideas?${params.toString()}`, {
          credentials: "include", signal: controller.signal, cache: "no-store",
        });
        if (!res.ok) throw new Error("Could not load ideas");
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (data.userId !== userId) throw new Error("Account changed");
        loadedRevision.current = revision;
        loadedStageRevision.current = stageRevision;
        startTransition(() => {
          setStages({ userId: data.userId, data: data.stages });
          setStageCounts({ userId: data.userId, counts: data.stageCounts });
          setIdeas(Array.isArray(data.ideas) ? data.ideas : []);
          setTotal(typeof data.total === "number" ? data.total : 0);
          setLoadedKey(requestKey);
          setRetry(0);
        });
      } catch {
        if (!controller.signal.aborted) setError("Could not load ideas. Please try again.");
      } finally {
        if (!controller.signal.aborted) setFetching(false);
      }
    }, navigationPending && query !== initialQuery ? 200 : 0);
    return () => { window.clearTimeout(handle); controller.abort(); };
  }, [safePage, query, pageSize, ready, revision, userId, requestKey, loadedKey, retry, navigationPending, initialQuery, sort, stage, saved, featured, stageRevision]);

  const busy = fetching || isPending || (navigationPending && !error);
  const showSkeleton = navigationPending && !error;
  const noResults = !busy && !error && ideas.length === 0 && view !== "split";

  const searchBox = (className: string) => (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[color:var(--muted)]">
        <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <input
        ref={searchRef}
        value={query}
        aria-label="Search ideas"
        onChange={(e) => change({ q: e.target.value })}
        placeholder="Search ideas…"
        className="h-11 w-full rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] pl-10 pr-10 text-sm text-[color:var(--foreground)] outline-none ring-[color:var(--ring)] placeholder:text-[color:var(--muted)] focus:ring-2"
      />
      {query ? <button type="button" className="ideas-clear-search" aria-label="Clear search" title="Clear search"
        onClick={() => { change({ q: "" }); searchRef.current?.focus(); }}><X size={15} aria-hidden /></button> : null}
    </div>
  );

  const pager = (className = "ideas-pager") => totalPages > 1 ? (
    <div className={className}>
      <p>
        Page <span>{safePage}</span> of <span>{totalPages}</span>
      </p>
      <div>
        <button type="button" disabled={safePage <= 1 || busy} onClick={() => change({ page: Math.max(1, safePage - 1) })}>Prev</button>
        <button type="button" disabled={safePage >= totalPages || busy} onClick={() => change({ page: Math.min(totalPages, safePage + 1) })}>Next</button>
      </div>
    </div>
  ) : null;

  return (
    <IdeaStageSeedContext.Provider value={stages.userId === userId && userId && stages.data ? { userId, revision: stages.data.revision, statuses: stages.data.statuses } : null}>
    <div ref={workspaceRef} className={`ideas-workspace${view === "split" ? " ideas-workspace--split" : ""}${covered ? " ideas-workspace--cover" : ""}`}>
      <div className="ideas-workspace-toolbar mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {view === "split" ? <p className="ideas-split-heading">Ideas</p> : searchBox("w-full sm:max-w-sm")}
        <IdeasToolbar options={options} total={total} signedIn={Boolean(userId)} fullscreen={fullscreen || covered} onToggleFullscreen={toggleFullscreen} onChange={change} />
      </div>

      {userId && stageCounts.userId === userId && stageCounts.counts ? <IdeaBuckets value={stage} counts={stageCounts.counts} onChange={(next) => change({ stage: next })} /> : null}

      <div ref={resultsRef} className={`ideas-results-viewport ideas-results-viewport--${view}`}>
      {!noResults ? <div ref={gridRef} aria-busy={busy} aria-label={view === "split" ? undefined : "Ideas"} className={view === "split" || view === "table" ? "ideas-results-fill relative" : view === "list" ? "relative ideas-results--list" : "relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
        {view === "split" ? <IdeasSplitView ideas={visibleIdeas} selectedSlug={idea} loading={showSkeleton} canEdit={canEdit} categories={categories} onIdeaChange={replaceIdea} onSelect={(slug) => change({ idea: slug })} listHeader={searchBox("w-full")} listFooter={pager("ideas-pager ideas-pager--panel")} /> : view === "table" ? <IdeasTable ideas={visibleIdeas} loading={showSkeleton} canEdit={canEdit} categories={categories} onIdeaChange={replaceIdea} /> : showSkeleton
          ? Array.from({ length: 6 }).map((_, i) => <IdeaCardSkeleton key={`sk-${i}`} />)
          : visibleIdeas.map((item) => <div key={item.id} data-idea-id={item.id}><IdeaCard idea={item} view={view} canEdit={canEdit} categoryOptions={categories} onIdeaChange={replaceIdea} /></div>)}
      </div> : null}

      {noResults ? (
        <div className="rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)] px-6 py-12 text-center">
          <p className="text-base font-semibold text-[color:var(--foreground)]">No ideas match</p>
          <p className="mt-2 text-sm text-[color:var(--muted)]">Try a different search or clear your filters.</p>
        </div>
      ) : null}
      </div>

      {error ? (
        <div role="alert" className="mt-4 flex items-center justify-between gap-3 text-sm">
          <p>{error}</p>
          <button type="button" onClick={() => setRetry((value) => value + 1)} className="font-semibold text-[color:var(--accent)]">Try again</button>
        </div>
      ) : null}
      <p role="status" className="sr-only">{busy ? "Updating ideas" : "Ideas loaded"}</p>

      {view === "split" ? null : pager()}
    </div>
    </IdeaStageSeedContext.Provider>
  );
}
