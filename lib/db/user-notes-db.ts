import "server-only";
import { sql } from "kysely";
import { getDb } from "@/lib/db";

// Private notes: every query is scoped to the owning user.

export async function getUserNote(userId: string, kind: string, itemKey: string): Promise<string> {
  const { rows } = await sql<{ body: string }>`
    select body from public.user_notes where user_id = ${userId} and kind = ${kind} and item_key = ${itemKey}
  `.execute(getDb());
  return rows[0]?.body ?? "";
}

/** Saving an empty note removes it. */
export async function saveUserNote(userId: string, kind: string, itemKey: string, body: string): Promise<void> {
  if (!body) {
    await sql`delete from public.user_notes where user_id = ${userId} and kind = ${kind} and item_key = ${itemKey}`.execute(getDb());
    return;
  }
  await sql`
    insert into public.user_notes (user_id, kind, item_key, body) values (${userId}, ${kind}, ${itemKey}, ${body})
    on conflict (user_id, kind, item_key) do update set body = excluded.body, updated_at = now()
  `.execute(getDb());
}
