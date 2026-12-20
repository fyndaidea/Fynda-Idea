"use server";

import CategoryPage from "@/app/categories/[slug]/page";
import CollectionPage from "@/app/collections/[slug]/page";
import { entrySheetKeyFromHref, type EntryKind } from "@/lib/entry-sheet-kinds";
import type { ReactNode } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PageProps = any;

const PAGES: Record<EntryKind, (props: PageProps) => Promise<ReactNode>> = {
  categories: CategoryPage,
  collections: CollectionPage,
};

/**
 * Renders a profile page on the server for the slide-in sheet, without a route change.
 * The pages apply their own published-only reads, so this shows nothing the page would not.
 */
export async function loadEntrySheet(key: string) {
  const valid = entrySheetKeyFromHref(`/${key}`);
  if (!valid) return null;
  const [kind, slug] = valid.split("/") as [EntryKind, string];
  try {
    return await PAGES[kind]({ params: Promise.resolve({ slug, id: slug }), searchParams: Promise.resolve({}) });
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_HTTP_ERROR_FALLBACK;404")) return null;
    throw error;
  }
}
