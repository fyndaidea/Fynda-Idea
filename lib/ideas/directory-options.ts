export const IDEA_SORTS = [
  { value: "updated", label: "Recently updated" },
  { value: "newest", label: "Newest added" },
  { value: "oldest", label: "Oldest added" },
  { value: "title", label: "Title A–Z" },
  { value: "score", label: "Highest score" },
] as const;
export type IdeaSort = (typeof IDEA_SORTS)[number]["value"];
export type DirectoryOptions = ReturnType<typeof parseDirectoryOptions>;
export type DirectoryView = "grid" | "list" | "table" | "split";

function directoryIdeaSlug(value: string | null) {
  const slug = (value ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{1,240}$/.test(slug) ? slug : "";
}

/** Cookie holding the view chosen in dashboard preferences. */
export const IDEA_VIEW_COOKIE = "fynda-idea-view";
export const IDEA_VIEWS: { value: DirectoryView; label: string }[] = [
  { value: "split", label: "Three columns" },
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
  { value: "table", label: "Table" },
];
export function directoryView(value: string | null | undefined, fallback: DirectoryView = "split"): DirectoryView {
  return IDEA_VIEWS.find((view) => view.value === value)?.value ?? fallback;
}

export function parseDirectoryOptions(params: URLSearchParams, preferredView: DirectoryView = "split") {
  const sort = params.get("sort");
  const bucket = (params.get("bucket") ?? "").toLowerCase();
  const view = params.get("view");
  return {
    q: params.get("q") ?? "",
    page: Math.min(100000, Math.max(1, Math.floor(Number(params.get("page")) || 1))),
    sort: (IDEA_SORTS.some((s) => s.value === sort) ? sort : "updated") as IdeaSort,
    // A bucket ID, "none" for ideas in no bucket, or "" for all.
    bucket: bucket === "none" || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(bucket) ? bucket : "",
    saved: params.get("saved") === "1",
    featured: params.get("featured") === "1",
    view: directoryView(view, preferredView),
    idea: directoryIdeaSlug(params.get("idea")),
  };
}
export function compareDirectoryIdeas(a: { id: string; title: string; score: number; updatedAt: Date | string; createdAt: Date | string }, b: typeof a, sort: IdeaSort) {
  let order = 0;
  if (sort === "score") order = b.score - a.score;
  if (sort === "title") order = a.title.toLowerCase() < b.title.toLowerCase() ? -1 : a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0;
  if (sort === "newest" || sort === "oldest") order = (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) * (sort === "oldest" ? -1 : 1);
  return order || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() || a.id.localeCompare(b.id);
}
