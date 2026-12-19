import "server-only";
import { sql } from "kysely";
import { getDb } from "@/lib/db";
import { ensureProfile } from "@/lib/db/profile";
import { BUCKETS_PER_USER_MAX, DEFAULT_BUCKETS, type BucketAssignments, type BucketSnapshot } from "@/lib/ideas/buckets";

// Every function is scoped to the owning user: never read or write a bucket without its userId.

export class BucketError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

/** Seeds the starting buckets. The last bucket cannot be deleted, so this only fires once per user. */
async function ensureDefaultBuckets(userId: string) {
  const existing = await getDb().selectFrom("idea_buckets").select("id").where("user_id", "=", userId).limit(1).executeTakeFirst();
  if (existing) return;
  await ensureProfile(userId);
  await getDb().insertInto("idea_buckets").values(DEFAULT_BUCKETS.map((name, index) => ({ user_id: userId, name, sort_order: index + 1 })))
    .onConflict((conflict) => conflict.doNothing()).execute();
}

export async function listIdeaBuckets(userId: string): Promise<BucketSnapshot> {
  await ensureDefaultBuckets(userId);
  const db = getDb();
  const [total, rows] = await Promise.all([
    db.selectFrom("ideas").where("status", "=", "published").select((eb) => eb.fn.countAll<string>().as("count")).executeTakeFirstOrThrow(),
    db.selectFrom("idea_buckets as b")
      .leftJoin("idea_bucket_items as i", "i.bucket_id", "b.id")
      .leftJoin("ideas", (join) => join.onRef("ideas.id", "=", "i.idea_id").on("ideas.status", "=", "published"))
      .select((eb) => ["b.id", "b.name", eb.fn.count<string>("ideas.id").as("count")])
      .where("b.user_id", "=", userId)
      .groupBy("b.id").orderBy("b.sort_order", "asc").orderBy("b.created_at", "asc").orderBy("b.name", "asc")
      .execute(),
  ]);
  const buckets = rows.map((row) => ({ id: String(row.id), name: row.name, count: Number(row.count) }));
  const all = Number(total.count);
  return { buckets, total: all, unbucketed: all - buckets.reduce((sum, bucket) => sum + bucket.count, 0) };
}

/** Slugs to keep for one bucket, or (for "none") the slugs to leave out. */
export async function bucketSlugs(userId: string, bucket: string) {
  let query = getDb().selectFrom("idea_bucket_items as i").innerJoin("ideas", "ideas.id", "i.idea_id").select("ideas.slug").where("i.user_id", "=", userId);
  if (bucket !== "none") query = query.where("i.bucket_id", "=", bucket);
  return (await query.execute()).map((row) => row.slug);
}

export async function bucketAssignments(userId: string, ideaIds: string[]): Promise<BucketAssignments> {
  const result: BucketAssignments = Object.fromEntries(ideaIds.map((id) => [id, null]));
  if (!ideaIds.length) return result;
  const rows = await getDb().selectFrom("idea_bucket_items").select(["idea_id", "bucket_id"]).where("user_id", "=", userId).where("idea_id", "in", ideaIds).execute();
  for (const row of rows) result[String(row.idea_id)] = String(row.bucket_id);
  return result;
}

/** The reasons kept with those ideas, for the ones that have one. */
export async function bucketNotes(userId: string, ideaIds: string[]): Promise<Record<string, string>> {
  if (!ideaIds.length) return {};
  const rows = await getDb().selectFrom("idea_bucket_items").select(["idea_id", "note"]).where("user_id", "=", userId).where("idea_id", "in", ideaIds).where("note", "!=", "").execute();
  return Object.fromEntries(rows.map((row) => [String(row.idea_id), row.note]));
}

async function assertNameFree(userId: string, name: string, exceptId?: string) {
  let query = getDb().selectFrom("idea_buckets").select("id").where("user_id", "=", userId).where(sql<string>`lower(name)`, "=", name.toLowerCase());
  if (exceptId) query = query.where("id", "!=", exceptId);
  if (await query.executeTakeFirst()) throw new BucketError("You already have a bucket with that name.", 409);
}

export async function createIdeaBucket(userId: string, name: string) {
  await ensureDefaultBuckets(userId);
  await assertNameFree(userId, name);
  const { count, last } = await getDb().selectFrom("idea_buckets")
    .select((eb) => [eb.fn.countAll<string>().as("count"), eb.fn.max("sort_order").as("last")]).where("user_id", "=", userId).executeTakeFirstOrThrow();
  if (Number(count) >= BUCKETS_PER_USER_MAX) throw new BucketError(`You can have up to ${BUCKETS_PER_USER_MAX} buckets.`);
  const row = await getDb().insertInto("idea_buckets").values({ user_id: userId, name, sort_order: Number(last ?? 0) + 1 }).returning(["id", "name"]).executeTakeFirstOrThrow();
  return { id: String(row.id), name: row.name };
}

export async function renameIdeaBucket(userId: string, id: string, name: string) {
  await assertNameFree(userId, name, id);
  const row = await getDb().updateTable("idea_buckets").set({ name }).where("id", "=", id).where("user_id", "=", userId).returning(["id", "name"]).executeTakeFirst();
  if (!row) throw new BucketError("Bucket not found.", 404);
  return { id: String(row.id), name: row.name };
}

/** Removes the bucket and its placements; the ideas themselves are untouched. */
export async function deleteIdeaBucket(userId: string, id: string) {
  const mine = await getDb().selectFrom("idea_buckets").select("id").where("user_id", "=", userId).execute();
  if (!mine.some((bucket) => String(bucket.id) === id)) throw new BucketError("Bucket not found.", 404);
  if (mine.length === 1) throw new BucketError("Keep at least one bucket.");
  await getDb().deleteFrom("idea_buckets").where("id", "=", id).where("user_id", "=", userId).execute();
}

/** Moves an idea into one of the user's buckets, or out of all of them when bucketId is null. */
export async function moveIdeaToBucket(userId: string, ideaId: string, bucketId: string | null, note = "") {
  const idea = await getDb().selectFrom("ideas").select("id").where("id", "=", ideaId).where("status", "=", "published").executeTakeFirst();
  if (!idea) throw new BucketError("Idea not found.", 404);
  if (!bucketId) {
    await getDb().deleteFrom("idea_bucket_items").where("user_id", "=", userId).where("idea_id", "=", ideaId).execute();
    return;
  }
  const bucket = await getDb().selectFrom("idea_buckets").select(["id", "name"]).where("id", "=", bucketId).where("user_id", "=", userId).executeTakeFirst();
  if (!bucket) throw new BucketError("Bucket not found.", 404);
  const reason = note.trim().slice(0, 2000);
  if (bucket.name.trim().toLowerCase() === "no build" && !reason) throw new BucketError("A reason is needed for No Build.", 428);
  await getDb().insertInto("idea_bucket_items").values({ user_id: userId, idea_id: ideaId, bucket_id: bucketId, note: reason })
    .onConflict((conflict) => conflict.columns(["user_id", "idea_id"]).doUpdateSet({ bucket_id: bucketId, note: reason, moved_at: new Date() })).execute();
}

/** Saves a new order. The list must be exactly this user's buckets, so a stale list changes nothing. */
export async function reorderIdeaBuckets(userId: string, ids: string[]) {
  await getDb().transaction().execute(async (trx) => {
    const mine = await trx.selectFrom("idea_buckets").select("id").where("user_id", "=", userId).forUpdate().execute();
    const owned = new Set(mine.map((bucket) => String(bucket.id)));
    if (new Set(ids).size !== ids.length || ids.length !== owned.size || !ids.every((id) => owned.has(id))) {
      throw new BucketError("Your buckets changed. Reload and try again.", 409);
    }
    for (const [index, id] of ids.entries()) {
      await trx.updateTable("idea_buckets").set({ sort_order: index + 1 }).where("id", "=", id).where("user_id", "=", userId).execute();
    }
  });
}
