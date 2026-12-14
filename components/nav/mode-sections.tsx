"use client";

import { Fragment, type ReactNode } from "react";
import { MODE_PRIORITY, arrange, type ModeSurface } from "@/lib/view-mode/modes";
import { useViewMode } from "@/lib/view-mode/store";

/**
 * Renders named blocks in the order the current view mode wants them. Ids are passed as keys
 * because a child written by a server component cannot be asked for its own.
 */
export function ModeSections({ surface, blocks }: { surface: ModeSurface; blocks: Record<string, ReactNode> }) {
  const mode = useViewMode();
  return arrange(Object.entries(blocks), ([id]) => id, MODE_PRIORITY[surface][mode]).map(([id, block]) => <Fragment key={id}>{block}</Fragment>);
}

/** The "On this page" links, in the same order as the blocks. */
export function useArrangedLinks(items: { href: string; label: string }[], surface: ModeSurface) {
  const mode = useViewMode();
  return arrange(items, (item) => item.href.slice(1), MODE_PRIORITY[surface][mode]);
}
