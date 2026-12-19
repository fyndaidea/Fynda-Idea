import { ITEM_KINDS, STAGES, TASK_STATUSES, type ItemKind, type Stage, type TaskStatus, type VaultItem, type VaultProject } from "./types";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Only web links are kept, so a saved link can never run script when clicked. */
export function webUrl(value: unknown): string | null {
  const raw = text(value, 500);
  if (!raw) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function projectChange(data: Record<string, unknown>) {
  const change: Partial<Pick<VaultProject, "name" | "description" | "stage" | "url">> = {};
  if (data.name !== undefined) {
    const name = text(data.name, 120);
    if (!name) return "Give the project a name";
    change.name = name;
  }
  if (data.description !== undefined) change.description = text(data.description, 10_000);
  if (data.stage !== undefined) {
    if (!STAGES.includes(data.stage as Stage)) return "Unknown stage";
    change.stage = data.stage as Stage;
  }
  if (data.url !== undefined) {
    const url = webUrl(data.url);
    if (url === null) return "Enter a web address";
    change.url = url;
  }
  return change;
}

export function newItem(data: Record<string, unknown>): Omit<VaultItem, "id" | "createdAt"> | string {
  if (!ITEM_KINDS.includes(data.kind as ItemKind)) return "Unknown kind";
  const kind = data.kind as ItemKind;
  const title = text(data.title, 200);
  if (!title) return "Give it a title";
  const url = webUrl(data.url);
  if (url === null) return "Enter a web address";
  const status = TASK_STATUSES.includes(data.status as TaskStatus) ? (data.status as TaskStatus) : "todo";
  let value: number | null = null;
  let date: string | null = null;
  if (kind === "metric") {
    value = typeof data.value === "number" ? data.value : Number.NaN;
    if (!Number.isFinite(value) || Math.abs(value) > 1e12) return "Enter a number";
    date = text(data.date, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) return "Enter a date";
  }
  return { kind, title, body: text(data.body, 10_000), status, url, value, date };
}

export const body = async (request: Request) => ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
