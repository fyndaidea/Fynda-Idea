import { isProtectedBucket, PROTECTED_MESSAGE } from "@/lib/buckets/protected";
import { NextRequest } from "next/server";
import { deleteIdeaBucket, renameIdeaBucket } from "@/lib/db/idea-buckets-db";
import { bucketIdSchema, bucketJson, bucketNameSchema, withBucketUser } from "@/lib/ideas/bucket-api";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return withBucketUser(request, "bucket PATCH", async (userId) => {
    const body = await request.json().catch(() => null);
    const name = bucketNameSchema.safeParse(body?.name);
    if (!bucketIdSchema.safeParse(id).success || !name.success) return bucketJson({ error: "Name must be 1 to 80 characters." }, 400);
    if (await isProtectedBucket(userId, id)) return bucketJson({ error: PROTECTED_MESSAGE }, 409);
    return bucketJson({ bucket: await renameIdeaBucket(userId, id, name.data) });
  });
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return withBucketUser(request, "bucket DELETE", async (userId) => {
    if (!bucketIdSchema.safeParse(id).success) return bucketJson({ error: "Invalid bucket" }, 400);
    if (await isProtectedBucket(userId, id)) return bucketJson({ error: PROTECTED_MESSAGE }, 409);
    await deleteIdeaBucket(userId, id);
    return bucketJson({ ok: true });
  });
}
