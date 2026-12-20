/** Directory sections whose profile pages open in the sheet, with the listing each belongs to. */
export const ENTRY_KINDS = {
  categories: "Categories",
  collections: "Collections",
} as const;

export type EntryKind = keyof typeof ENTRY_KINDS;

const ENTRY_HREF = /^\/([a-z-]+)\/([a-z0-9][a-z0-9-]*)\/?$/i;

/** "kind/slug" when `href` is exactly a directory profile path, otherwise null. */
export function entrySheetKeyFromHref(href: string): string | null {
  const match = ENTRY_HREF.exec(href);
  if (!match) return null;
  // Influencer profiles live under /people.
  const kind = match[1] === "influencers" ? "people" : match[1];
  return Object.hasOwn(ENTRY_KINDS, kind) ? `${kind}/${match[2].toLowerCase()}` : null;
}
