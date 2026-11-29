"use client";

import Link from "next/link";
import "./idea-detail.css";
import { useRef, useEffect, createContext, useContext } from "react";
import { useAuth } from "@/lib/auth-context";
import { IDEA_BUCKETS, type IdeaProgressStatus } from "@/lib/ideas/progress";
import { ShimmerBlock } from "@/components/ui/Shimmer";
import { useIdeaProgress, type IdeaStageSeed } from "./useIdeaProgress";
import { IdeaStageMenu } from "./IdeaStageMenu";

export const IdeaStageSeedContext = createContext<{ userId: string; revision?: string; statuses: Record<string, IdeaProgressStatus | null> } | null>(null);

export function IdeaStatusControl({ ideaId, initial, onChange, compact = false, quickMoves = false }: {
  ideaId: string;
  initial?: IdeaStageSeed;
  onChange?: (status: IdeaProgressStatus | null) => void;
  compact?: boolean;
  /** Replaces the stage menu with one button per review bucket. */
  quickMoves?: boolean;
}) {
  const { user, loading } = useAuth();
  const seeds = useContext(IdeaStageSeedContext);
  const seed = initial ?? (seeds && Object.hasOwn(seeds.statuses, ideaId) ? { userId: seeds.userId, status: seeds.statuses[ideaId], revision: seeds.revision } : undefined);
  const owner = useRef(user?.id);
  useEffect(() => { owner.current = user?.id; }, [user?.id]);
  const progress = useIdeaProgress(user?.id, ideaId, user?.id === seed?.userId ? seed : undefined);
  if (loading) return <ShimmerBlock className="h-9 w-36" rounded="rounded-lg" label="Loading your idea status" />;
  if (!user) return compact ? <span className="idea-stage-badge">No status</span> : <Link className="idea-personal-status-login" href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "/ideas")}`}>Sign in to track this idea</Link>;
  return <div className={`idea-personal-status${compact ? " idea-personal-status--compact" : ""}`}>
    {quickMoves ? null : <IdeaStageMenu
      key={`${user.id}-${ideaId}`} status={progress.status} ready={progress.ready} busy={progress.busy}
      onChange={async (next) => {
        const userId = user.id;
        if (await progress.save(next) && owner.current === userId) onChange?.(next);
      }} />}
    {quickMoves ? <div className="idea-move" role="group" aria-label="Move to bucket">
      {IDEA_BUCKETS.filter((bucket) => bucket.value !== "" && bucket.value !== "none").map((bucket) => (
        <button key={bucket.value} type="button" aria-pressed={progress.status === bucket.value} disabled={!progress.ready || progress.busy}
          onClick={async () => {
            const userId = user.id;
            const next = bucket.value as IdeaProgressStatus;
            if (progress.status !== next && await progress.save(next) && owner.current === userId) onChange?.(next);
          }}>{bucket.label}</button>
      ))}
    </div> : null}
    <span className="idea-personal-status-hint" aria-live="polite">{progress.busy ? "Saving…" : compact ? "" : quickMoves
        // A stage outside the buckets (set from the tracker) would otherwise be invisible here.
        ? progress.status && !IDEA_BUCKETS.some((bucket) => bucket.value === progress.status) ? `Current stage: ${progress.status}` : "Only you see this"
        : "Private · on your dashboard"}</span>
    {progress.error ? <p role="alert">{progress.error}<button type="button" onClick={progress.retry}>Try again</button></p> : null}
  </div>;
}
