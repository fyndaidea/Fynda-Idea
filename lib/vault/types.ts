export const STAGES = ["idea", "planning", "building", "launched", "paused"] as const;
export type Stage = (typeof STAGES)[number];
export const ITEM_KINDS = ["idea", "task", "metric", "reference"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export const TASK_STATUSES = ["todo", "doing", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_USER_BYTES = 100 * 1024 * 1024;
/** Shown in the page; anything else is only ever downloaded. */
export const INLINE_IMAGES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

export type VaultProject = {
  id: string;
  name: string;
  description: string;
  stage: Stage;
  url: string;
  updatedAt: string;
};
export type VaultSummary = VaultProject & { tasks: number; done: number; files: number };
export type VaultItem = {
  id: string;
  kind: ItemKind;
  title: string;
  body: string;
  status: TaskStatus;
  url: string;
  value: number | null;
  date: string | null;
  createdAt: string;
};
export type VaultFile = { id: string; name: string; mime: string; size: number; createdAt: string };
