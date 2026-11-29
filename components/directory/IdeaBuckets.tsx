"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import { useAuth } from "@/lib/auth-context";
import { BUCKET_NAME_MAX } from "@/lib/ideas/buckets";
import { NewBucketForm } from "./IdeaBucketControl";
import { useIdeaBuckets } from "./useIdeaBuckets";
import "./idea-buckets.css";

/** The bucket section of the filter panel: pick one, or create, rename and delete. */
export function IdeaBucketFilter({ value, onChange }: { value: string; onChange: (bucket: string) => void }) {
  const { user } = useAuth();
  const group = useId();
  const { snapshot, error, retry, create, rename, remove } = useIdeaBuckets(user?.id);
  if (!user) return null;
  const selected = snapshot?.buckets.find((bucket) => bucket.id === value);
  const option = (id: string, label: string, count: number) => (
    <label key={id || "all"} className="ideas-radio">
      <input type="radio" name={group} checked={value === id} onChange={() => onChange(id)} />
      <span>{label}</span>
      <small className="idea-bucket-count">{count.toLocaleString("en-US")}</small>
      {value === id ? <Check size={14} aria-hidden /> : null}
    </label>
  );
  return (
    <fieldset className="ideas-stage-filter">
      <legend>Bucket</legend>
      {!snapshot ? <p className="ideas-filter-help">{error ? <button type="button" onClick={retry}>{error} Try again</button> : "Loading your buckets…"}</p> : (
        <>
          {option("", "All ideas", snapshot.total)}
          {snapshot.buckets.map((bucket) => option(bucket.id, bucket.name, bucket.count))}
          {snapshot.unbucketed > 0 || value === "none" ? option("none", "No bucket", snapshot.unbucketed) : null}
          <div className="idea-bucket-manage">
            <NewBucketForm onCreate={async (name) => Boolean(await create(name))} />
            {selected ? (
              <div>
                <button type="button" onClick={() => {
                  const name = window.prompt("Rename bucket", selected.name)?.trim();
                  if (name && name !== selected.name) void rename(selected.id, name.slice(0, BUCKET_NAME_MAX));
                }}>Rename “{selected.name}”</button>
                {snapshot.buckets.length > 1 ? <button type="button" onClick={async () => {
                  if (window.confirm(`Delete the bucket “${selected.name}”? Its ideas stay in your list with no bucket.`) && await remove(selected.id)) onChange("");
                }}>Delete</button> : null}
              </div>
            ) : null}
            {error ? <p role="alert" className="idea-bucket-error">{error}</p> : null}
          </div>
        </>
      )}
    </fieldset>
  );
}
