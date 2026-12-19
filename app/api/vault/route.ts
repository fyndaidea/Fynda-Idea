import type { NextRequest } from "next/server";
import { body, projectChange } from "@/lib/vault/input";
import { fail, reply, withOwner } from "@/lib/vault/server";
import { createProject, listProjects } from "@/lib/vault/store";

export const dynamic = "force-dynamic";

export const GET = (request: NextRequest) => withOwner(request, async (user) => reply({ projects: await listProjects(user) }));

export const POST = (request: NextRequest) =>
  withOwner(request, async (user) => {
    const change = projectChange({ name: (await body(request)).name ?? "" });
    if (typeof change === "string") return fail(400, change);
    const id = await createProject(user, change.name!);
    return id ? reply({ id }) : fail(409, "You have reached 100 projects");
  });
