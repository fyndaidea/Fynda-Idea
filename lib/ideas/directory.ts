import "server-only";
import { randomUUID } from "node:crypto";
import { listIdeas, countIdeas } from "@/lib/db/ideas-db";
import { bucketAssignments, bucketSlugs, listIdeaBuckets } from "@/lib/db/idea-buckets-db";
import { getProfileFavorites } from "@/lib/favorites/store";
import type { BucketAssignments, BucketSnapshot } from "./buckets";
import type { DirectoryOptions } from "./directory-options";

export type DirectoryBuckets = { revision: string; snapshot: BucketSnapshot; assignments: BucketAssignments };

export async function ideasDirectory(options: DirectoryOptions, userId?: string, pageSize = 24) {
  const favorites = userId ? (await getProfileFavorites(userId)).idea.map(item => item.id) : [];
  let includeSlugs: string[] | undefined = options.saved ? favorites : undefined;
  let excludeSlugs: string[] | undefined;
  if (options.bucket) {
    const matches = userId ? await bucketSlugs(userId, options.bucket) : [];
    if (userId && options.bucket === "none") excludeSlugs = matches;
    else includeSlugs = includeSlugs ? includeSlugs.filter(slug => matches.includes(slug)) : matches;
  }
  const filters = { search: options.q || undefined, featuredOnly: options.featured, includeSlugs, excludeSlugs };
  const total = await countIdeas(filters);
  const page = Math.min(options.page, Math.max(1, Math.ceil(total / pageSize)));
  const ideas = await listIdeas({ ...filters, limit: pageSize, offset: (page - 1) * pageSize, favoriteSlugs: favorites, sortBy: options.sort });
  let buckets: DirectoryBuckets | undefined;
  if (userId) {
    // The list still renders if buckets fail; each control retries on its own.
    try {
      const [snapshot, assignments] = await Promise.all([listIdeaBuckets(userId), bucketAssignments(userId, ideas.map(idea => idea.id))]);
      buckets = { revision: randomUUID(), snapshot, assignments };
    } catch (error) { console.error("[ideas buckets]", error); }
  }
  return { ideas, total, page, pageSize, favorites, userId: userId ?? null, buckets };
}
