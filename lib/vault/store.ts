import "server-only";
import { sql } from "kysely";
import { database } from "./server";
import { INLINE_IMAGES, MAX_USER_BYTES, type VaultFile, type VaultItem, type VaultProject, type VaultSummary } from "./types";

// Everything here is private: each statement is scoped to the owning user.

const db = () => database();
const project = sql.raw(`id, name, description, stage, url, updated_at as "updatedAt"`);
const item = sql.raw(
  `id, kind, title, body, status, url, value::float8 as value, to_char(happened_on, 'YYYY-MM-DD') as date, created_at as "createdAt"`
);
const file = sql.raw(`id, name, mime, size, created_at as "createdAt"`);

export async function listProjects(userId: string): Promise<VaultSummary[]> {
  const { rows } = await sql<VaultSummary>`
    select ${project},
      (select count(*)::int from public.vault_items i where i.project_id = p.id and i.kind = 'task') as tasks,
      (select count(*)::int from public.vault_items i where i.project_id = p.id and i.kind = 'task' and i.status = 'done') as done,
      (select count(*)::int from public.vault_files f where f.project_id = p.id) as files
    from public.vault_projects p where user_id = ${userId} order by updated_at desc limit 100
  `.execute(db());
  return rows;
}

/** Null when the user already has 100 projects. */
export async function createProject(userId: string, name: string): Promise<string | null> {
  const { rows } = await sql<{ id: string }>`
    insert into public.vault_projects (user_id, name)
    select ${userId}, ${name} where (select count(*) from public.vault_projects where user_id = ${userId}) < 100
    returning id
  `.execute(db());
  return rows[0]?.id ?? null;
}

export async function getProject(userId: string, id: string) {
  const { rows } = await sql<VaultProject>`
    select ${project} from public.vault_projects where id = ${id} and user_id = ${userId}
  `.execute(db());
  if (!rows[0]) return null;
  const items = await sql<VaultItem>`
    select ${item} from public.vault_items where project_id = ${id} and user_id = ${userId} order by created_at
  `.execute(db());
  const files = await sql<VaultFile>`
    select ${file} from public.vault_files where project_id = ${id} and user_id = ${userId} order by created_at desc
  `.execute(db());
  return { project: rows[0], items: items.rows, files: files.rows };
}

export async function updateProject(userId: string, id: string, change: Partial<Pick<VaultProject, "name" | "description" | "stage" | "url">>) {
  const { rows } = await sql<VaultProject>`
    update public.vault_projects set
      name = coalesce(${change.name ?? null}, name),
      description = coalesce(${change.description ?? null}, description),
      stage = coalesce(${change.stage ?? null}, stage),
      url = coalesce(${change.url ?? null}, url),
      updated_at = now()
    where id = ${id} and user_id = ${userId}
    returning ${project}
  `.execute(db());
  return rows[0] ?? null;
}

export async function deleteProject(userId: string, id: string) {
  await sql`delete from public.vault_projects where id = ${id} and user_id = ${userId}`.execute(db());
}

const touch = (userId: string, id: string) =>
  sql`update public.vault_projects set updated_at = now() where id = ${id} and user_id = ${userId}`.execute(db());

export async function addItem(userId: string, projectId: string, input: Omit<VaultItem, "id" | "createdAt">) {
  const { rows } = await sql<VaultItem>`
    insert into public.vault_items (project_id, user_id, kind, title, body, status, url, value, happened_on)
    select id, user_id, ${input.kind}, ${input.title}, ${input.body}, ${input.status}, ${input.url}, ${input.value}, ${input.date}::date
    from public.vault_projects
    where id = ${projectId} and user_id = ${userId}
      and (select count(*) from public.vault_items where project_id = ${projectId}) < 1000
    returning ${item}
  `.execute(db());
  if (rows[0]) await touch(userId, projectId);
  return rows[0] ?? null;
}

export async function setItemStatus(userId: string, projectId: string, itemId: string, status: string) {
  const { rows } = await sql<VaultItem>`
    update public.vault_items set status = ${status}
    where id = ${itemId} and project_id = ${projectId} and user_id = ${userId}
    returning ${item}
  `.execute(db());
  if (rows[0]) await touch(userId, projectId);
  return rows[0] ?? null;
}

export async function deleteItem(userId: string, projectId: string, itemId: string) {
  await sql`delete from public.vault_items where id = ${itemId} and project_id = ${projectId} and user_id = ${userId}`.execute(db());
}

export async function addFile(
  userId: string,
  projectId: string,
  upload: { name: string; mime: string; data: Buffer }
): Promise<VaultFile | "full" | null> {
  const used = await sql<{ bytes: number }>`
    select coalesce(sum(size), 0)::float8 as bytes from public.vault_files where user_id = ${userId}
  `.execute(db());
  if (used.rows[0]!.bytes + upload.data.length > MAX_USER_BYTES) return "full";
  const { rows } = await sql<VaultFile>`
    insert into public.vault_files (project_id, user_id, name, mime, size, data)
    select id, user_id, ${upload.name}, ${upload.mime}, ${upload.data.length}, ${upload.data}
    from public.vault_projects where id = ${projectId} and user_id = ${userId}
    returning ${file}
  `.execute(db());
  if (rows[0]) await touch(userId, projectId);
  return rows[0] ?? null;
}

export async function readFile(userId: string, projectId: string, fileId: string) {
  const { rows } = await sql<{ name: string; mime: string; data: Buffer }>`
    select name, mime, data from public.vault_files where id = ${fileId} and project_id = ${projectId} and user_id = ${userId}
  `.execute(db());
  const found = rows[0];
  return found ? { ...found, inline: INLINE_IMAGES.includes(found.mime) } : null;
}

export async function deleteFile(userId: string, projectId: string, fileId: string) {
  await sql`delete from public.vault_files where id = ${fileId} and project_id = ${projectId} and user_id = ${userId}`.execute(db());
}
