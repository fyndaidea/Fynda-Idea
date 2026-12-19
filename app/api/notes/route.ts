import { NextRequest, NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/get-api-user";
import { getUserNote, saveUserNote } from "@/lib/db/user-notes-db";

export const dynamic = "force-dynamic";

const NOTE_MAX = 5000;
const valid = (kind: unknown, key: unknown): boolean =>
  typeof kind === "string" && /^[a-z][a-z-]{0,31}$/.test(kind) && typeof key === "string" && key.length > 0 && key.length <= 200;

/** The caller's own note on one item. */
export async function GET(request: NextRequest) {
  const auth = await getApiUser(request);
  if (!auth?.userId) return NextResponse.json({ error: "Sign in to keep notes" }, { status: 401 });
  const kind = request.nextUrl.searchParams.get("kind");
  const key = request.nextUrl.searchParams.get("key");
  if (!valid(kind, key)) return NextResponse.json({ error: "kind and key are required" }, { status: 400 });
  try {
    return NextResponse.json({ body: await getUserNote(auth.userId, kind!, key!) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("Note read error:", e);
    return NextResponse.json({ error: "Could not load your note" }, { status: 500 });
  }
}

/** PUT { kind, key, body }. An empty body removes the note. */
export async function PUT(request: NextRequest) {
  const auth = await getApiUser(request);
  if (!auth?.userId) return NextResponse.json({ error: "Sign in to keep notes" }, { status: 401 });
  const data = (await request.json().catch(() => null)) as { kind?: unknown; key?: unknown; body?: unknown } | null;
  if (!data || !valid(data.kind, data.key) || typeof data.body !== "string") {
    return NextResponse.json({ error: "kind, key and body are required" }, { status: 400 });
  }
  try {
    await saveUserNote(auth.userId, data.kind as string, data.key as string, data.body.trim().slice(0, NOTE_MAX));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Note save error:", e);
    return NextResponse.json({ error: "Could not save your note" }, { status: 500 });
  }
}
