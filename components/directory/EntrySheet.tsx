"use client";

import { ChevronLeft, RotateCw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ENTRY_KINDS, type EntryKind } from "@/lib/entry-sheet-kinds";
import { ModeSwitcher } from "@/components/nav/mode-switcher";

/**
 * Label under an icon button, right-aligned to it. Portaled with a fixed position so no clipping
 * or stacking inside the sheet can hide it.
 */
function BarTooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);

  const show = useCallback(() => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (rect) setPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
  }, []);
  const hide = useCallback(() => setPos(null), []);

  return (
    <>
      <span ref={anchorRef} className="inline-flex" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
        {children}
      </span>
      {pos
        ? createPortal(
            <span
              role="tooltip"
              style={{ position: "fixed", top: pos.top, right: pos.right, zIndex: 2200 }}
              className="pointer-events-none whitespace-nowrap rounded-md bg-[color:var(--foreground)] px-2 py-1 text-[11px] font-medium text-[color:var(--background)] shadow-md"
            >
              {label}
            </span>,
            document.body
          )
        : null}
    </>
  );
}

const SLIDE_MS = 300;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Slide-up frame for a directory profile. It is rendered by the sheet host from client state, so opening,
 * switching entries and closing never touch the URL or browser history. The full page is one plain
 * link away.
 */
export default function EntrySheet({
  entryKey,
  children,
  canGoBack,
  onBack,
  onClose,
  lead,
  toolbar,
  onRefresh,
}: {
  /** Shown first in the bar. */
  lead?: React.ReactNode;
  /** Rows pinned between the bar and the profile (the buckets window). */
  toolbar?: React.ReactNode;
  entryKey: string;
  children: React.ReactNode;
  canGoBack: boolean;
  onBack: () => void;
  onClose: () => void;
  /** Loads the profile again; the button spins until the promise settles. */
  onRefresh?: () => Promise<unknown> | void;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const closing = useRef(false);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const kind = entryKey.split("/")[0] as EntryKind;

  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [entryKey]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const site = document.querySelector<HTMLElement>("[data-site-scroll]");
    const overflow = site?.style.overflow ?? "";
    if (site) site.style.overflow = "hidden";
    return () => {
      if (site) site.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
    if (prefersReducedMotion()) onClose();
    else window.setTimeout(onClose, SLIDE_MS - 40);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Only the sheet on top answers.
      e.preventDefault();
      // The buckets window leaves Escape to a profile opened on top of it.
      if (toolbar && document.querySelectorAll("[data-tool-sheet], [data-entry-sheet], [data-agency-sheet]").length > 1) return;
      close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [close, toolbar]);

  return (
    <div data-entry-sheet className="fixed inset-0 z-[210]">
      {/* The bar above already says where this came from. */}
      <style>{"[data-entry-sheet] [data-back-link] { display: none; }"}</style>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close details"
        onClick={close}
        className={`absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Directory details"
        className={`absolute inset-x-0 bottom-0 mx-auto flex h-dvh w-full flex-col overflow-clip bg-[color:var(--background)] text-[color:var(--foreground)] shadow-2xl outline-none transition-transform ease-out motion-reduce:transition-none ${open ? "translate-y-0" : "translate-y-full"}`}
        style={{ transitionDuration: `${SLIDE_MS}ms` }}
      >
        <div className="relative flex shrink-0 items-center justify-between gap-3 border-b border-[color:var(--card-border)] bg-[color:var(--card)] px-4 py-2.5">
          <span aria-hidden className="pointer-events-none absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-[color:var(--card-border)]" />
          {canGoBack ? (
            <BarTooltip label="Back">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[color:var(--card-muted)] text-[color:var(--muted)] transition hover:text-[color:var(--foreground)]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
            </BarTooltip>
          ) : null}
          {lead}
          <div className="flex min-h-8 min-w-0 flex-1 items-center">
            <Link href={`/${kind}`} className="text-sm font-medium text-[color:var(--muted)] hover:text-[color:var(--foreground)]">
              {ENTRY_KINDS[kind]}
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ModeSwitcher />
            {onRefresh ? (
              <button
                type="button"
                onClick={refresh}
                aria-label="Refresh"
                aria-busy={refreshing}
                title="Refresh"
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-[color:var(--card-muted)] text-[color:var(--muted)] transition hover:text-[color:var(--foreground)]"
              >
                <RotateCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} strokeWidth={1.75} aria-hidden />
              </button>
            ) : null}
            <BarTooltip label="Close (Esc)">
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-full bg-[color:var(--card-muted)] text-[color:var(--muted)] transition hover:text-[color:var(--foreground)]"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </BarTooltip>
          </div>
        </div>
        {toolbar}
        <div ref={bodyRef} data-site-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:has-[[data-viewport-page]]:overflow-clip [&_[data-viewport-page]]:lg:h-full">
          {children}
        </div>
      </div>
    </div>
  );
}
