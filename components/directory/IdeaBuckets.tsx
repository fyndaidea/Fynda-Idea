"use client";

import { useAuth } from "@/lib/auth-context";
import { BUCKET_NAME_MAX } from "@/lib/ideas/buckets";
import { NewBucketForm } from "./IdeaBucketControl";
import { useIdeaBuckets } from "./useIdeaBuckets";
import "./idea-buckets.css";

/** Tabs over the directory, one per bucket, with create, rename and delete. */
export function IdeaBuckets({ value, onChange }: { value: string; onChange: (bucket: string) => void }) {
  const { user } = useAuth();
  const { snapshot, error, create, rename, remove } = useIdeaBuckets(user?.id);
  if (!user || !snapshot) return null;
  const selected = snapshot.buckets.find((bucket) => bucket.id === value);
  const tab = (id: string, label: string, count: number) => (
    <button key={id || "all"} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{label}<span>{count.toLocaleString("en-US")}</span></button>
  );
  return (
    <nav className="idea-buckets" aria-label="Your buckets">
      {tab("", "All", snapshot.total)}
      {snapshot.buckets.map((bucket) => tab(bucket.id, bucket.name, bucket.count))}
      {snapshot.unbucketed > 0 || value === "none" ? tab("none", "No bucket", snapshot.unbucketed) : null}
      <NewBucketForm onCreate={async (name) => Boolean(await create(name))} />
      {selected ? (
        <>
          <button type="button" className="idea-bucket-action" onClick={() => {
            const name = window.prompt("Rename bucket", selected.name)?.trim();
            if (name && name !== selected.name) void rename(selected.id, name.slice(0, BUCKET_NAME_MAX));
          }}>Rename</button>
          {snapshot.buckets.length > 1 ? <button type="button" className="idea-bucket-action" onClick={async () => {
            if (window.confirm(`Delete the bucket “${selected.name}”? Its ideas stay in your list with no bucket.`) && await remove(selected.id)) onChange("");
          }}>Delete</button> : null}
        </>
      ) : null}
      {error ? <p role="alert" className="idea-bucket-error">{error}</p> : null}
    </nav>
  );
}
