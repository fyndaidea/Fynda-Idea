"use client";

import { IDEA_BUCKETS, type IdeaStageCounts } from "@/lib/ideas/progress";
import type { DirectoryOptions } from "@/lib/ideas/directory-options";

/** Tabs that split the signed-in user's ideas by stage. */
export function IdeaBuckets({ value, counts, onChange }: { value: DirectoryOptions["stage"]; counts: IdeaStageCounts; onChange: (stage: DirectoryOptions["stage"]) => void }) {
  return (
    <nav className="idea-buckets" aria-label="Idea buckets">
      {IDEA_BUCKETS.filter((bucket) => bucket.value !== "none" || counts.none > 0 || value === "none").map((bucket) => (
        <button key={bucket.label} type="button" aria-pressed={value === bucket.value} onClick={() => onChange(bucket.value)}>
          {bucket.label}<span>{(counts[bucket.value] ?? 0).toLocaleString("en-US")}</span>
        </button>
      ))}
    </nav>
  );
}
