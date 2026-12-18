export const BUCKET_NAME_MAX = 80;
export const BUCKETS_PER_USER_MAX = 50;
/** Given to each user the first time their buckets are read; all can be renamed or deleted. */
export const DEFAULT_BUCKETS = ["To review", "In review", "Shortlisted", "Ready to build", "Build", "No Build", "Rejected", "Completed"];

export type IdeaBucket = { id: string; name: string; count: number };
/** Counts cover published ideas only. */
export type BucketSnapshot = { buckets: IdeaBucket[]; total: number; unbucketed: number };
/** Idea ID to bucket ID, or null when the idea is in none. */
export type BucketAssignments = Record<string, string | null>;
