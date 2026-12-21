"use client";

import { opensInDialog } from "@/lib/dialog-preference";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { ShimmerBlock } from "@/components/ui/Shimmer";
import { closeEntrySheet, openEntrySheet, popEntrySheet, restoreEntrySheet, useEntrySheetStack } from "@/lib/entry-sheet-controller";
import { entrySheetKeyFromHref } from "@/lib/entry-sheet-kinds";
import EntrySheet from "./EntrySheet";

/** Clicks on plain links to a directory profile open the sheet instead of navigating. */
function useEntryLinkInterception() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // A link in this sheet that another dialog takes over: step aside so that one is not left underneath.
      const inside = (event.target as Element | null)?.closest?.("[data-entry-sheet] a[href]") as HTMLAnchorElement | null;
      if (inside && event.defaultPrevented && !entrySheetKeyFromHref(new URL(inside.href).pathname)) closeEntrySheet();
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!opensInDialog()) return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download") || link.hasAttribute("data-full-page")) return;
      // Search results handle their own click: they close the search, then open the sheet.
      if (link.hasAttribute("data-search-result")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.search || url.hash) return;
      const key = entrySheetKeyFromHref(url.pathname);
      if (!key) {
        // A link in the sheet back to the page already behind it changes no path, so close here.
        if (url.pathname === window.location.pathname && link.closest("[data-entry-sheet]")) closeEntrySheet();
        return;
      }
      // Capture phase, before Next's <Link> handler: stopping here keeps the router out of it.
      event.preventDefault();
      event.stopPropagation();
      openEntrySheet(key);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}

/** `version` changes on refresh, so the profile remounts and its own requests run again. */
type Loaded = { key: string; node: ReactNode; version?: number };

/** The slide-in profile sheet, mounted once in the root layout. */
export default function EntrySheetHost({ load }: { load: (key: string) => Promise<ReactNode> }) {
  const stack = useEntrySheetStack();
  useEffect(restoreEntrySheet, []);
  const key = stack[stack.length - 1] ?? null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEntryLinkInterception();

  // The sheet never changes the URL itself, so a new path means a link took the visitor elsewhere
  // (a category, a listing). Close once that page is ready.
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    closeEntrySheet();
  }, [pathname]);

  useEffect(() => {
    if (!key) return;
    let live = true;
    load(key)
      .then((node) => live && setLoaded({ key, node: node ?? <Notice>This profile could not be found.</Notice> }))
      .catch(() =>
        live &&
        setLoaded({
          key,
          node: (
            <Notice>
              Could not load this profile.{" "}
              <button type="button" className="underline" onClick={() => setAttempt((value) => value + 1)}>
                Try again
              </button>
            </Notice>
          ),
        })
      );
    return () => {
      live = false;
    };
  }, [key, attempt, load]);

  const refresh = () =>
    load(key!)
      .then((node) => {
        if (node) setLoaded((old) => (old?.key === key ? { key: key!, node, version: (old.version ?? 0) + 1 } : old));
      })
      // Keep what is showing if the reload fails.
      .catch(() => {});

  if (!key) return null;
  return (
    <EntrySheet entryKey={key} canGoBack={stack.length > 1} onBack={popEntrySheet} onClose={closeEntrySheet} onRefresh={refresh}>
      {loaded?.key === key ? <Fragment key={loaded.version ?? 0}>{loaded.node}</Fragment> : <EntrySheetShimmer />}
    </EntrySheet>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <p className="p-8 text-sm text-[color:var(--muted)]">{children}</p>;
}

function EntrySheetShimmer() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 pt-6 sm:px-5 lg:px-6" aria-label="Loading profile">
      <ShimmerBlock className="h-24 w-full rounded-xl" />
      <ShimmerBlock className="h-64 w-full rounded-xl" />
    </div>
  );
}
