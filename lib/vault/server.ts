import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getApiUser } from "@/lib/auth/get-api-user";
import { getDb } from "@/lib/db";

/** This app's database and sign-in, so the rest of the vault is the same everywhere. */
export const database = () => getDb();

export async function vaultUser(request: NextRequest): Promise<string | null> {
  return (await getApiUser(request))?.userId ?? null;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });
export const reply = (body: unknown) => NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });

/** Runs a handler for the signed-in owner; unexpected errors never leak details. */
export async function withOwner(request: NextRequest, run: (userId: string) => Promise<Response>): Promise<Response> {
  try {
    const userId = await vaultUser(request);
    return userId ? await run(userId) : fail(401, "Sign in to use Venture Vault");
  } catch (error) {
    console.error("Venture Vault error:", error);
    return fail(500, "Something went wrong. Try again.");
  }
}
