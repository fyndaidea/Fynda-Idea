"use client";

import { Ban } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";

/** Under the title of anything the signed-in user has decided not to build, with why. */
export function NoBuildStatus({ item }: { item: string }) {
  const { user } = useAuth();
  const key = user ? `${user.id ?? user.email}:${item}` : null;
  const [found, setFound] = useState<{ key: string; reason: string | null } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const changed = () => setVersion((v) => v + 1);
    window.addEventListener("fynda:bucket-moved", changed);
    return () => window.removeEventListener("fynda:bucket-moved", changed);
  }, []);

  useEffect(() => {
    if (!key) return;
    const ac = new AbortController();
    fetch(`/api/buckets/status?${new URLSearchParams({ item })}`, { credentials: "include", cache: "no-store", signal: ac.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { reason: string | null } | null) => data && setFound({ key, reason: data.reason }))
      .catch(() => {});
    return () => ac.abort();
  }, [key, item, version]);

  // Never show what was loaded for another person or item.
  if (!found || found.key !== key || found.reason === null) return null;
  return (
    <div role="status" className="mt-2 rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card-muted)] px-3 py-2 text-[13px] leading-5 text-[color:var(--foreground)]">
      <span className="inline-flex items-center gap-1.5 font-semibold text-[color:var(--accent)]">
        <Ban className="h-3.5 w-3.5" aria-hidden />
        No Build
      </span>
      {found.reason ? <p className="mt-0.5 whitespace-pre-wrap break-words">{found.reason}</p> : null}
    </div>
  );
}
