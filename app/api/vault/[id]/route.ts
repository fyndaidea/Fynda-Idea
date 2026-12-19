import type { NextRequest } from "next/server";
import { body, projectChange } from "@/lib/vault/input";
import { fail, reply, UUID, withOwner } from "@/lib/vault/server";
import { deleteProject, getProject, updateProject } from "@/lib/vault/store";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

const owned = (request: NextRequest, context: Context, run: (user: string, id: string) => Promise<Response>) =>
  withOwner(request, async (user) => {
    const { id } = await context.params;
    return UUID.test(id) ? run(user, id) : fail(404, "Project not found");
  });

export const GET = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const found = await getProject(user, id);
    return found ? reply(found) : fail(404, "Project not found");
  });

export const PATCH = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const change = projectChange(await body(request));
    if (typeof change === "string") return fail(400, change);
    const project = await updateProject(user, id, change);
    return project ? reply({ project }) : fail(404, "Project not found");
  });

export const DELETE = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    await deleteProject(user, id);
    return reply({ ok: true });
  });
