import { NextRequest } from "next/server";
import { moveIdeaToBucket } from "@/lib/db/idea-buckets-db";
import { bucketIdSchema, bucketJson, withBucketUser } from "@/lib/ideas/bucket-api";

export const dynamic = "force-dynamic";

/** POST { ideaId, bucketId }. A null bucketId takes the idea out of the caller's buckets. */
export async function POST(request: NextRequest) {
  return withBucketUser(request, "bucket move", async (userId) => {
    const body = await request.json().catch(() => null);
    if (body?.expectedUserId !== undefined && body.expectedUserId !== userId) return bucketJson({ error: "Your account changed. Reload and try again." }, 409);
    if (!bucketIdSchema.safeParse(body?.ideaId).success || (body.bucketId !== null && !bucketIdSchema.safeParse(body.bucketId).success)) return bucketJson({ error: "Valid idea and bucket required" }, 400);
    await moveIdeaToBucket(userId, body.ideaId, body.bucketId, typeof body.note === "string" ? body.note : "");
    return bucketJson({ ok: true });
  });
}
