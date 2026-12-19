import type { NextRequest } from "next/server";
import { fail, reply, UUID, withOwner } from "@/lib/vault/server";
import { addFile, deleteFile, readFile } from "@/lib/vault/store";
import { MAX_FILE_BYTES } from "@/lib/vault/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

const owned = (request: NextRequest, context: Context, run: (user: string, id: string) => Promise<Response>) =>
  withOwner(request, async (user) => {
    const { id } = await context.params;
    return UUID.test(id) ? run(user, id) : fail(404, "Project not found");
  });

export const POST = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 100_000) return fail(413, "Files can be up to 4 MB");
    const file = (await request.formData().catch(() => null))?.get("file");
    if (!(file instanceof File) || !file.size) return fail(400, "Choose a file");
    if (file.size > MAX_FILE_BYTES) return fail(413, "Files can be up to 4 MB");
    const saved = await addFile(user, id, {
      name: file.name.slice(0, 200) || "file",
      mime: /^[\w.+-]+\/[\w.+-]+$/.test(file.type) ? file.type : "application/octet-stream",
      data: Buffer.from(await file.arrayBuffer()),
    });
    if (saved === "full") return fail(409, "Your 100 MB of file space is full");
    return saved ? reply({ file: saved }) : fail(404, "Project not found");
  });

export const GET = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const fileId = request.nextUrl.searchParams.get("file") ?? "";
    const found = UUID.test(fileId) ? await readFile(user, id, fileId) : null;
    if (!found) return fail(404, "File not found");
    return new Response(new Uint8Array(found.data), {
      headers: {
        // Anything that is not a plain image is downloaded, never opened as a page.
        "Content-Type": found.inline ? found.mime : "application/octet-stream",
        "Content-Disposition": `${found.inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(found.name)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  });

export const DELETE = (request: NextRequest, context: Context) =>
  owned(request, context, async (user, id) => {
    const fileId = request.nextUrl.searchParams.get("file") ?? "";
    if (!UUID.test(fileId)) return fail(400, "file is required");
    await deleteFile(user, id, fileId);
    return reply({ ok: true });
  });
