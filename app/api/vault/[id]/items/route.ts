import type { NextRequest } from "next/server";
import { body, newItem } from "@/lib/vault/input";
import { fail, reply, UUID, withOwner } from "@/lib/vault/server";
import { addItem, deleteItem, setItemStatus } from "@/lib/vault/store";
import { TASK_STATUSES, type TaskStatus } from "@/lib/vault/types";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

const owned = (request: NextRequest, context: Context, run: (user: string, id: string) => Promise<Response>) =>
  withOwner(request, async (user) => {
    const { id } = await context.params;
    return UUID.test(id) ? run(user, id) : fail(404, "Project not found");
  });

export const POST = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const input = newItem(await body(request));
    if (typeof input === "string") return fail(400, input);
    const item = await addItem(user, id, input);
    return item ? reply({ item }) : fail(404, "Could not add to this project");
  });

export const PATCH = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const data = await body(request);
    if (!UUID.test(String(data.id)) || !TASK_STATUSES.includes(data.status as TaskStatus)) return fail(400, "id and status are required");
    const item = await setItemStatus(user, id, String(data.id), String(data.status));
    return item ? reply({ item }) : fail(404, "Task not found");
  });

export const DELETE = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const item = request.nextUrl.searchParams.get("item") ?? "";
    if (!UUID.test(item)) return fail(400, "item is required");
    await deleteItem(user, id, item);
    return reply({ ok: true });
  });
