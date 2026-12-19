import { NextRequest } from "next/server";
import { bucketAssignments, bucketNotes, createIdeaBucket, listIdeaBuckets } from "@/lib/db/idea-buckets-db";
import { bucketIdSchema, bucketJson, bucketNameSchema, withBucketUser } from "@/lib/ideas/bucket-api";

export const dynamic = "force-dynamic";

/** The caller's buckets. `?ideaIds=a,b` also returns which bucket holds each idea. */
export async function GET(request: NextRequest) {
  return withBucketUser(request, "buckets GET", async (userId) => {
    const ids = [...new Set((request.nextUrl.searchParams.get("ideaIds") ?? "").split(",").filter(Boolean))];
    if (ids.length > 100 || ids.some((id) => !bucketIdSchema.safeParse(id).success)) return bucketJson({ error: "Choose up to 100 valid ideas" }, 400);
    const [snapshot, assignments, notes] = await Promise.all([listIdeaBuckets(userId), bucketAssignments(userId, ids), bucketNotes(userId, ids)]);
    return bucketJson({ userId, ...snapshot, assignments, notes });
  });
}

export async function POST(request: NextRequest) {
  return withBucketUser(request, "buckets POST", async (userId) => {
    const body = await request.json().catch(() => null);
    const name = bucketNameSchema.safeParse(body?.name);
    if (!name.success) return bucketJson({ error: "Name must be 1 to 80 characters." }, 400);
    return bucketJson({ bucket: await createIdeaBucket(userId, name.data) }, 201);
  });
}
