import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/get-api-user";
import { BucketError } from "@/lib/db/idea-buckets-db";
import { BUCKET_NAME_MAX } from "./buckets";

export const bucketHeaders = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" };
export const bucketIdSchema = z.string().uuid();
export const bucketNameSchema = z.string().trim().min(1).max(BUCKET_NAME_MAX);

export function bucketJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: bucketHeaders });
}

/** Runs a bucket handler as the verified caller; the owner never comes from the request body. */
export async function withBucketUser(request: NextRequest, label: string, run: (userId: string) => Promise<NextResponse>) {
  const auth = await getApiUser(request);
  if (!auth) return bucketJson({ error: "Unauthorized" }, 401);
  try { return await run(auth.userId); }
  catch (error) {
    if (error instanceof BucketError) return bucketJson({ error: error.message }, error.status);
    console.error(`[${label}]`, error);
    return bucketJson({ error: "Could not update your buckets. Try again." }, 500);
  }
}
