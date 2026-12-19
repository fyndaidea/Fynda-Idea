"use client";

import { isDefaultBucketName } from "@/lib/buckets/default-names";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useId, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { BUCKET_NAME_MAX } from "@/lib/ideas/buckets";
import { NewBucketForm } from "./IdeaBucketControl";
import { useIdeaBuckets } from "./useIdeaBuckets";
import "./idea-buckets.css";

/** The bucket section of the filter panel: pick one, or create, rename and delete. */
export function IdeaBucketFilter({ value, onChange }: { value: string; onChange: (bucket: string) => void }) {
  const { user } = useAuth();
  const group = useId();
  const { snapshot, error, retry, create, rename, remove, reorder } = useIdeaBuckets(user?.id);
  const [reordering, setReordering] = useState(false);
  const [moving, setMoving] = useState(false);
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
  const shift = async (from: number, to: number) => {
    if (!snapshot || moving) return;
    const ids = snapshot.buckets.map((bucket) => bucket.id);
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    setMoving(true);
    await reorder(ids);
    setMoving(false);
  };
  return (
    <fieldset className="ideas-stage-filter">
      <legend>Bucket</legend>
      {!snapshot ? <p className="ideas-filter-help">{error ? <button type="button" onClick={retry}>{error} Try again</button> : "Loading your buckets…"}</p> : (
        <>
          {option("", "All ideas", snapshot.total)}
          {reordering ? snapshot.buckets.map((bucket, index) => (
            <div key={bucket.id} className="idea-bucket-order">
              <span>{bucket.name}</span>
              <button type="button" aria-label={`Move ${bucket.name} up`} disabled={moving || index === 0} onClick={() => void shift(index, index - 1)}><ChevronUp size={14} aria-hidden /></button>
              <button type="button" aria-label={`Move ${bucket.name} down`} disabled={moving || index === snapshot.buckets.length - 1} onClick={() => void shift(index, index + 1)}><ChevronDown size={14} aria-hidden /></button>
            </div>
          )) : snapshot.buckets.map((bucket) => option(bucket.id, bucket.name, bucket.count))}
          {snapshot.unbucketed > 0 || value === "none" ? option("none", "No bucket", snapshot.unbucketed) : null}
          <div className="idea-bucket-manage">
            {snapshot.buckets.length > 1 ? <button type="button" className="idea-bucket-new" onClick={() => setReordering((on) => !on)}>{reordering ? "Done reordering" : "Reorder buckets"}</button> : null}
            <NewBucketForm onCreate={async (name) => Boolean(await create(name))} />
            {selected && !isDefaultBucketName(selected.name) ? (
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
