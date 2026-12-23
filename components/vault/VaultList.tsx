"use client";

import { Frame } from "@/components/ui/page-frame";
import { ListTools } from "@/components/ui/list-tools";
import { ToolbarAction } from "@/components/ui/toolbar-action";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { VaultSummary } from "@/lib/vault/types";
import { api, card, field, muted, primary, secondary, send, SignedIn } from "./shared";

function Projects() {
  const router = useRouter();
  const [projects, setProjects] = useState<VaultSummary[] | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let live = true;
    api<{ projects: VaultSummary[] }>("/api/vault")
      .then((data) => live && (setProjects(data.projects), setError("")))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [attempt]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>("/api/vault", send("POST", { name }));
      router.push(`/vault/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Frame title="Venture Vault" description="Plan, build and track your own projects. Only you can see them.">
      {projects?.length ? <ToolbarAction label={adding ? "Close" : "New project"} icon={adding ? "close" : "add"} pressed={adding} onClick={() => setAdding(!adding)} /> : null}
      {adding || projects?.length === 0 ? (
        <form onSubmit={create} className="mt-4 flex max-w-xl gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Name your new project" aria-label="Project name" autoFocus={adding} className={field} />
          <button type="submit" disabled={busy || !name.trim()} className={primary}>
            New project
          </button>
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm">
          {error}{" "}
          <button type="button" className="underline" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </p>
      ) : null}

      {projects === null && !error ? <p className={`mt-8 text-sm ${muted}`}>Loading…</p> : null}
      {projects?.length === 0 ? (
        <div className={`${card} mt-8 p-8 text-center`}>
          <EmptyState>No projects yet</EmptyState>
          <p className={`mt-1 text-sm ${muted}`}>Name one above to start planning it.</p>
          <button type="button" className={`${secondary} mt-4`} onClick={() => setName("My first project")}>
            Suggest a name
          </button>
        </div>
      ) : null}
      {projects?.length ? (
        <ListTools placeholder="Search projects…" noun={["project", "projects"]}>
          <ul data-list className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/vault/${p.id}`} className={`${card} block h-full p-4 hover:border-[color:var(--foreground)]`}>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>{p.stage}</p>
                  <p className="mt-1 truncate text-[15px] font-semibold">{p.name}</p>
                  <p className={`mt-1 line-clamp-2 min-h-10 text-[13px] leading-5 ${muted}`}>{p.description || "No description yet."}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[color:var(--card-border)]">
                    <div className="h-full bg-[color:var(--foreground)]" style={{ width: `${p.tasks ? (p.done / p.tasks) * 100 : 0}%` }} />
                  </div>
                  <p className={`mt-2 text-[12px] ${muted}`}>
                    {p.done}/{p.tasks} tasks · {p.files} {p.files === 1 ? "file" : "files"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </ListTools>
      ) : null}
    </Frame>
  );
}

export function VaultList() {
  return <SignedIn>{() => <Projects />}</SignedIn>;
}
