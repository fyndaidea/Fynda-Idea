import { NextRequest } from "next/server";
import { reorderIdeaBuckets } from "@/lib/db/idea-buckets-db";
import { bucketIdSchema, bucketJson, withBucketUser } from "@/lib/ideas/bucket-api";

export const dynamic = "force-dynamic";

/** PUT { ids } — every one of the caller's bucket ids, in the order they should show. */
export async function PUT(request: NextRequest) {
  return withBucketUser(request, "buckets order", async (userId) => {
    const body = await request.json().catch(() => null);
    const ids = bucketIdSchema.array().max(50).safeParse(body?.ids);
    if (!ids.success) return bucketJson({ error: "ids must be a list of bucket ids" }, 400);
    await reorderIdeaBuckets(userId, ids.data);
    return bucketJson({ ok: true });
  });
}
