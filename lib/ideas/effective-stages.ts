import "server-only";
import { randomUUID } from "node:crypto";
import { listIdeaProgress } from "@/lib/db/idea-progress-db";
import type { IdeaProgressStatus } from "./progress";

export type StageSnapshot = { revision: string; statuses: Record<string, IdeaProgressStatus | null>; errors: Record<string, string> };

export async function effectiveIdeaStages(userId: string, ideas: { id: string }[]): Promise<StageSnapshot> {
  const progress = await listIdeaProgress(userId);
  return { revision: randomUUID(), statuses: Object.fromEntries(ideas.map(idea => [idea.id, progress.find(p => p.ideaId === idea.id)?.status ?? null])), errors: {} };
}
