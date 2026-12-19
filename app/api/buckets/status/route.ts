import { NextRequest, NextResponse } from "next/server";
import { sql } from "kysely";
import { getApiUser } from "@/lib/auth/get-api-user";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET ?item= — the reason, when this user has put the item in No Build. */
export async function GET(request: NextRequest) {
  try {
    const userId = (await getApiUser(request))?.userId;
    if (!userId) return NextResponse.json({ reason: null });
    const item = request.nextUrl.searchParams.get("item") ?? "";
    const { rows } = await sql<{ note: string }>`
      select i.note from public.idea_bucket_items i
      join public.idea_buckets b on b.id = i.bucket_id
      join public.ideas e on e.id = i.idea_id
      where i.user_id = ${userId} and e.id::text = ${item} and lower(btrim(b.name)) = 'no build'
    `.execute(getDb());
    return NextResponse.json({ reason: rows[0]?.note ?? null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("No Build status error:", error);
    return NextResponse.json({ error: "Failed to load the status" }, { status: 500 });
  }
}
