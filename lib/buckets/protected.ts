import "server-only";
import { sql } from "kysely";
import { getDb } from "@/lib/db";
import { isDefaultBucketName } from "./default-names";

export const PROTECTED_MESSAGE = "Default buckets can't be renamed or deleted.";

export async function isProtectedBucket(userId: string, bucketId: string) {
  const { rows } = await sql<{ name: string }>`
    select name from public.idea_buckets where id::text = ${bucketId} and user_id = ${userId}
  `.execute(getDb());
  return rows[0] ? isDefaultBucketName(rows[0].name) : false;
}
