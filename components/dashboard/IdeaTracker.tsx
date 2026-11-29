"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { NewBucketForm } from "@/components/directory/IdeaBucketControl";
import { useIdeaBuckets } from "@/components/directory/useIdeaBuckets";
import { ShimmerBlock } from "@/components/ui/Shimmer";

/** The signed-in user's buckets; each opens the directory filtered to it. */
export function IdeaTracker({ compact = false }: { compact?: boolean }) {
  const { user, loading } = useAuth();
  const { snapshot, error, retry, create } = useIdeaBuckets(user?.id);
  const userId = user?.id;
  // Always re-read on arrival: ideas may have moved since the store was filled.
  useEffect(() => { if (userId) retry(); }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !snapshot) return <div role="alert" className="rounded-xl border border-[color:var(--card-border)] p-5 text-sm"><p>{error}</p><button type="button" className="mt-2 text-[color:var(--accent)]" onClick={retry}>Try again</button></div>;
  if (loading || !snapshot) return <div aria-busy="true" aria-label="Loading your buckets" className="space-y-3 rounded-xl border border-[color:var(--card-border)] p-5"><ShimmerBlock className="h-5 w-40" /><ShimmerBlock className="h-20 w-full" /></div>;
  return <section className="rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="dash-kicker">Your workflow</p><h2 className="mt-1 text-lg font-semibold tracking-tight">Idea buckets</h2><p className="mt-1 text-xs text-[color:var(--muted)]">Private to you. Sort ideas into them from the Ideas page.</p></div>{compact ? <Link className="text-sm text-[color:var(--accent)]" href="/dashboard?section=ideas">View all →</Link> : <NewBucketForm onCreate={async (name) => Boolean(await create(name))} />}</div>
    <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{snapshot.buckets.map((bucket) => <li key={bucket.id}><Link href={`/ideas?bucket=${bucket.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[color:var(--card-border)] p-4 text-sm font-semibold hover:border-[color:var(--foreground)]"><span className="min-w-0 truncate">{bucket.name}</span><span className="font-normal tabular-nums text-[color:var(--muted)]">{bucket.count.toLocaleString("en-US")}</span></Link></li>)}</ul>
    {error ? <p role="alert" className="mt-3 text-xs text-[color:var(--accent)]">{error}</p> : null}
  </section>;
}
