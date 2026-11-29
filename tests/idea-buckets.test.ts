import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import type { Database } from "../lib/db/schema";
import { createIdea } from "../lib/db/ideas-db";
import { bucketAssignments, bucketSlugs, createIdeaBucket, deleteIdeaBucket, listIdeaBuckets, moveIdeaToBucket, renameIdeaBucket } from "../lib/db/idea-buckets-db";
import { DEFAULT_BUCKETS } from "../lib/ideas/buckets";

// Needs migration 45. Everything runs in one transaction that is rolled back.
test("buckets are private to their owner and hold each idea once", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = new Kysely<Database>({ dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 }) }) });
  const previous = globalThis.__fyndaDb;
  const rollback = new Error("rollback bucket fixture");
  try {
    await assert.rejects(db.transaction().execute(async (trx) => {
      globalThis.__fyndaDb = trx;
      const [a, b] = [randomUUID(), randomUUID()];
      const idea = await createIdea({ title: "Bucket fixture", slug: `bucket-${randomUUID()}`, status: "published" });
      const mine = await listIdeaBuckets(a);
      assert.deepEqual(mine.buckets.map((bucket) => bucket.name), DEFAULT_BUCKETS);
      const custom = await createIdeaBucket(a, "Someday");
      await assert.rejects(() => createIdeaBucket(a, "someday"), /already have/);
      await moveIdeaToBucket(a, idea.id, mine.buckets[0].id);
      await moveIdeaToBucket(a, idea.id, custom.id);
      assert.equal((await bucketAssignments(a, [idea.id]))[idea.id], custom.id);
      assert.deepEqual(await bucketSlugs(a, custom.id), [idea.slug]);
      await listIdeaBuckets(b);
      await assert.rejects(() => moveIdeaToBucket(b, idea.id, custom.id), /Bucket not found/);
      await assert.rejects(() => renameIdeaBucket(b, custom.id, "Taken"), /not found/);
      await assert.rejects(() => deleteIdeaBucket(b, custom.id), /not found/);
      assert.equal((await bucketAssignments(b, [idea.id]))[idea.id], null);
      await deleteIdeaBucket(a, custom.id);
      assert.equal((await bucketAssignments(a, [idea.id]))[idea.id], null);
      throw rollback;
    }), (error) => error === rollback);
  } finally { globalThis.__fyndaDb = previous; await db.destroy(); }
});
