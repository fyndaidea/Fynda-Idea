// The fixed set of idea stages.
export const IDEA_PROGRESS_GROUPS = [
  { name: "Review & selection", options: ["Raw", "To Review", "Under Review", "Reviewed", "Analyzed", "Potential", "🔥Ready for build"] },
  { name: "In progress", options: ["In Progress", "MVP / Build"] },
  { name: "Complete", options: ["Live / Launched", "Paused", "Killed", "Archived"] },
] as const;
export type IdeaProgressStatus = (typeof IDEA_PROGRESS_GROUPS)[number]["options"][number];
export const IDEA_PROGRESS_STATUSES = IDEA_PROGRESS_GROUPS.flatMap((group) => [...group.options]) as IdeaProgressStatus[];
export function isIdeaProgressStatus(value: unknown): value is IdeaProgressStatus {
  return typeof value === "string" && IDEA_PROGRESS_STATUSES.includes(value as IdeaProgressStatus);
}
export type IdeaProgress = {
  ideaId: string;
  slug: string;
  title: string;
  summary: string;
  status: IdeaProgressStatus;
  updatedAt: string;
};

/** The buckets shown as tabs on the ideas page, with friendlier labels for some stage names. */
export const IDEA_BUCKETS = [
  { value: "", label: "All" },
  { value: "To Review", label: "To review" },
  { value: "Under Review", label: "In review" },
  { value: "Potential", label: "Shortlisted" },
  { value: "🔥Ready for build", label: "Ready to build" },
  { value: "Killed", label: "Rejected" },
  { value: "none", label: "No status" },
] as const;
export type IdeaStageCounts = Record<string, number>;
