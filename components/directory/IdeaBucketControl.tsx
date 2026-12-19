"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ShimmerBlock } from "@/components/ui/Shimmer";
import { useAuth } from "@/lib/auth-context";
import { BUCKET_NAME_MAX } from "@/lib/ideas/buckets";
import { useIdeaBuckets } from "./useIdeaBuckets";
import "./idea-buckets.css";

/** Inline "new bucket" field, shared by the tabs and the idea panel. */
export function NewBucketForm({ onCreate, label = "New bucket" }: { onCreate: (name: string) => Promise<boolean>; label?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    if (await onCreate(name.trim())) { setName(""); setOpen(false); }
    setSaving(false);
  };
  if (!open) return <button type="button" className="idea-bucket-new" onClick={() => setOpen(true)}>+ {label}</button>;
  return (
    <form className="idea-bucket-form" onSubmit={submit} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } }}>
      <input autoFocus value={name} maxLength={BUCKET_NAME_MAX} placeholder="Bucket name" aria-label="New bucket name" onChange={(event) => setName(event.target.value)} />
      <button type="submit" disabled={saving || !name.trim()}>{saving ? "Adding…" : "Create"}</button>
      <button type="button" aria-label="Cancel new bucket" onClick={() => setOpen(false)}>×</button>
    </form>
  );
}

/** Puts one idea into one of the signed-in user's buckets: a select on cards, buttons in the idea panel. */
export function IdeaBucketControl({ ideaId, compact = false }: { ideaId: string; compact?: boolean }) {
  const { user, loading } = useAuth();
  const { snapshot, current, note, ready, busy, error, retry, move, create } = useIdeaBuckets(user?.id, ideaId);
  if (loading) return <ShimmerBlock className="h-9 w-36" rounded="rounded-lg" label="Loading your buckets" />;
  if (!user) return compact ? <span className="idea-stage-badge">No bucket</span> : <Link className="idea-bucket-login" href={`/login?next=${encodeURIComponent("/ideas")}`}>Sign in to sort this idea</Link>;
  const problem = error ? <p role="alert" className="idea-bucket-error">{error} <button type="button" onClick={retry}>Try again</button></p> : null;
  if (!ready || !snapshot) return problem ?? <ShimmerBlock className="h-9 w-36" rounded="rounded-lg" label="Loading your buckets" />;
  if (compact) {
    return (
      <div className="idea-bucket-compact">
        <select className="idea-bucket-select" aria-label="Bucket" value={current ?? ""} disabled={busy} onChange={(event) => void move(ideaId, event.target.value || null)}>
          <option value="">No bucket</option>
          {snapshot.buckets.map((bucket) => <option key={bucket.id} value={bucket.id}>{bucket.name}</option>)}
        </select>
        {problem}
      </div>
    );
  }
  return (
    <div className="idea-bucket-panel">
      <div className="idea-move" role="group" aria-label="Move to bucket">
        {snapshot.buckets.map((bucket) => (
          <button key={bucket.id} type="button" title={bucket.name} aria-pressed={current === bucket.id} disabled={busy}
            onClick={() => void move(ideaId, current === bucket.id ? null : bucket.id)}>{bucket.name}</button>
        ))}
      </div>
      {note ? <p className="idea-bucket-hint"><strong>Reason:</strong> {note}</p> : null}
      <NewBucketForm onCreate={async (name) => {
        const bucket = await create(name);
        return bucket ? move(ideaId, bucket.id) : false;
      }} />
      {busy ? <p className="idea-bucket-hint" role="status">Saving…</p> : null}
      {problem}
    </div>
  );
}
