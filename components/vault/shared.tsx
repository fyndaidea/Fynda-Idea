"use client";

import { Frame } from "@/components/ui/page-frame";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";

export const card = "rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)]";
export const field =
  "w-full rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 py-2 text-sm text-[color:var(--foreground)] outline-none focus:border-[color:var(--foreground)]";
export const primary =
  "h-9 shrink-0 rounded-lg border border-[color:var(--foreground)] bg-[color:var(--foreground)] px-4 text-[13px] font-semibold text-[color:var(--background)] disabled:opacity-40";
export const secondary =
  "inline-flex h-9 shrink-0 items-center rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-[13px] font-medium hover:border-[color:var(--foreground)] disabled:opacity-40";
export const muted = "text-[color:var(--muted)]";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: "include", ...init });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Try again.");
  return data as T;
}

export const send = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

/** The vault is private, so signed-out visitors are asked to sign in. */
export function SignedIn({ children }: { children: (userId: string) => ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  if (loading) return <p className={`p-6 text-sm ${muted}`}>Loading…</p>;
  if (!user) {
    return (
      <Frame title="Venture Vault">
        <div className="py-12 text-center">
          <p className={`mt-2 text-sm ${muted}`}>Plan, build and track your own projects. Only you can see them.</p>
          <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={`${primary} mt-5 inline-flex items-center`}>
            Sign in
          </Link>
        </div>
      </Frame>
    );
  }
  const userId = String(user.id ?? user.email);
  return <div key={userId}>{children(userId)}</div>;
}
