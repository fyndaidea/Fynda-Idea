"use client";

import { Frame } from "@/components/ui/page-frame";
import { EmptyState } from "@/components/ui/empty-state";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { analyse, metricsOf, SAMPLE } from "@/lib/vault/analysis";
import {
  INLINE_IMAGES,
  MAX_FILE_BYTES,
  STAGES,
  TASK_STATUSES,
  type VaultFile,
  type VaultItem,
  type VaultProject as Project,
} from "@/lib/vault/types";
import { api, card, field, muted, primary, secondary, send, SignedIn } from "./shared";

type Data = { project: Project; items: VaultItem[]; files: VaultFile[] };
type Draft = { kind: VaultItem["kind"]; title: string; body?: string; url?: string; value?: number; date?: string };
type Actions = {
  add: (draft: Draft) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
  move: (id: string, status: string) => Promise<void>;
  save: (change: Partial<Project>) => Promise<boolean>;
  upload: (files: FileList) => Promise<void>;
  removeFile: (id: string) => Promise<void>;
  busy: boolean;
};

const TABS = ["Overview", "Ideas", "Tasks", "Files", "Analytics", "References", "Analysis"] as const;
const STATUS_LABEL = { todo: "To do", doing: "Doing", done: "Done" } as const;

function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={`Delete ${label}`} title="Delete" onClick={onClick} className={`shrink-0 rounded-md p-1.5 ${muted} hover:text-[color:var(--foreground)]`}>
      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden />
    </button>
  );
}

const Sample = () => (
  <span className={`rounded-full border border-[color:var(--card-border)] px-2 py-0.5 text-[10px] font-semibold uppercase ${muted}`}>Sample</span>
);

function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold uppercase tracking-wide">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Overview({ data, actions }: { data: Data; actions: Actions }) {
  const { project } = data;
  const [description, setDescription] = useState(project.description);
  const [url, setUrl] = useState(project.url);
  const [saved, setSaved] = useState(false);
  const changed = description !== project.description || url !== project.url;
  return (
    <Panel
      title="Description"
      aside={
        <button type="button" className={secondary} onClick={() => setDescription(SAMPLE.description(project.name))} disabled={Boolean(description.trim())} title="Fills an empty description with a starting draft">
          Generate with AI (sample)
        </button>
      }
    >
      <textarea
        value={description}
        onChange={(e) => (setDescription(e.target.value), setSaved(false))}
        rows={8}
        maxLength={10000}
        placeholder="Who is it for, what problem does it solve, and how?"
        aria-label="Description"
        className={`${field} resize-y leading-6`}
      />
      <label className={`mt-3 block text-[12px] ${muted}`}>
        Link to the live product or repository
        <input value={url} onChange={(e) => (setUrl(e.target.value), setSaved(false))} placeholder="https://" className={`${field} mt-1`} />
      </label>
      <div className="mt-3 flex items-center justify-end gap-3">
        {saved && !changed ? <span role="status" className={`text-[12px] ${muted}`}>Saved</span> : null}
        {project.url ? (
          <a href={project.url} target="_blank" rel="noreferrer" className={secondary}>
            Open link
          </a>
        ) : null}
        <button type="button" className={primary} disabled={!changed || actions.busy} onClick={async () => setSaved(await actions.save({ description, url }))}>
          Save
        </button>
      </div>
    </Panel>
  );
}

/** A title and an optional detail, for ideas and references. */
function AddForm({ kind, actions, titleHint, bodyHint, withUrl }: { kind: "idea" | "reference" | "task"; actions: Actions; titleHint: string; bodyHint?: string; withUrl?: boolean }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await actions.add({ kind, title, body, url })) {
      setTitle("");
      setBody("");
      setUrl("");
    }
  };
  return (
    <form onSubmit={submit} className="mb-4 grid gap-2">
      <div className="flex flex-wrap gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder={titleHint} aria-label={titleHint} className={`${field} min-w-0 flex-1`} />
        {withUrl ? <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" aria-label="Link" className={`${field} min-w-0 flex-1`} /> : null}
        <button type="submit" disabled={!title.trim() || actions.busy} className={primary}>
          Add
        </button>
      </div>
      {bodyHint ? <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={10000} placeholder={bodyHint} aria-label={bodyHint} className={`${field} resize-y`} /> : null}
    </form>
  );
}

function Ideas({ data, actions }: { data: Data; actions: Actions }) {
  const ideas = data.items.filter((i) => i.kind === "idea").reverse();
  const brainstorm = async () => {
    for (const idea of SAMPLE.ideas(data.project.name)) {
      if (!ideas.some((i) => i.title === idea.title) && !(await actions.add({ kind: "idea", ...idea }))) return;
    }
  };
  return (
    <Panel
      title="Ideas and brainstorming"
      aside={
        <button type="button" className={secondary} disabled={actions.busy} onClick={() => void brainstorm()}>
          Brainstorm with AI (sample)
        </button>
      }
    >
      <AddForm kind="idea" actions={actions} titleHint="An idea" bodyHint="Say more (optional)" />
      {ideas.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {ideas.map((idea) => (
            <li key={idea.id} className="flex items-start gap-2 rounded-lg border border-[color:var(--card-border)] p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{idea.title}</p>
                {idea.body ? <p className={`mt-1 whitespace-pre-wrap break-words text-[13px] leading-5 ${muted}`}>{idea.body}</p> : null}
              </div>
              <Remove label={idea.title} onClick={() => void actions.remove(idea.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No ideas yet.</EmptyState>
      )}
    </Panel>
  );
}

function Tasks({ data, actions }: { data: Data; actions: Actions }) {
  const tasks = data.items.filter((i) => i.kind === "task");
  const suggest = async () => {
    for (const title of SAMPLE.tasks) {
      if (!tasks.some((t) => t.title === title) && !(await actions.add({ kind: "task", title }))) return;
    }
  };
  return (
    <Panel
      title="Build and track"
      aside={
        <button type="button" className={secondary} disabled={actions.busy} onClick={() => void suggest()}>
          Suggest tasks (sample)
        </button>
      }
    >
      <AddForm kind="task" actions={actions} titleHint="A task" />
      <div className="grid gap-3 md:grid-cols-3">
        {TASK_STATUSES.map((status) => {
          const column = tasks.filter((t) => t.status === status);
          return (
            <div key={status} className="rounded-xl bg-[color:var(--background)] p-2">
              <h3 className={`px-1 pb-2 text-[12px] font-semibold uppercase ${muted}`}>
                {STATUS_LABEL[status]} · {column.length}
              </h3>
              <ul className="grid gap-2">
                {column.map((task) => (
                  <li key={task.id} className={`${card} !rounded-lg p-2.5`}>
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1 break-words text-[13px]">{task.title}</p>
                      <Remove label={task.title} onClick={() => void actions.remove(task.id)} />
                    </div>
                    <select value={task.status} onChange={(e) => void actions.move(task.id, e.target.value)} aria-label={`Status of ${task.title}`} className={`mt-1.5 rounded-md border border-[color:var(--card-border)] bg-[color:var(--card)] px-1.5 py-1 text-[12px] ${muted}`}>
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function Files({ data, actions }: { data: Data; actions: Actions }) {
  const src = (file: VaultFile) => `/api/vault/${data.project.id}/files?file=${file.id}`;
  return (
    <Panel
      title="Files and screenshots"
      aside={
        <label className={`${secondary} cursor-pointer`}>
          {actions.busy ? "Working…" : "Upload"}
          <input
            type="file"
            multiple
            className="sr-only"
            disabled={actions.busy}
            onChange={(e) => {
              const input = e.currentTarget;
              if (input.files?.length) void actions.upload(input.files).finally(() => (input.value = ""));
            }}
          />
        </label>
      }
    >
      <p className={`mb-3 text-[12px] ${muted}`}>Up to {MAX_FILE_BYTES / 1024 / 1024} MB each, 100 MB in total. Only you can open them.</p>
      {data.files.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.files.map((file) => (
            <li key={file.id} className="overflow-hidden rounded-lg border border-[color:var(--card-border)]">
              {INLINE_IMAGES.includes(file.mime) ? (
                <a href={src(file)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private bytes, not optimisable */}
                  <img src={src(file)} alt={file.name} className="h-36 w-full object-cover" />
                </a>
              ) : null}
              <div className="flex items-center gap-2 p-2.5">
                <a href={src(file)} className="min-w-0 flex-1 truncate text-[13px] underline-offset-2 hover:underline" title={file.name}>
                  {file.name}
                </a>
                <span className={`text-[11px] ${muted}`}>{file.size < 1024 * 1024 ? `${Math.ceil(file.size / 1024)} KB` : `${(file.size / 1024 / 1024).toFixed(1)} MB`}</span>
                <Remove label={file.name} onClick={() => void actions.removeFile(file.id)} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`text-sm ${muted}`}>Nothing uploaded yet.</p>
      )}
    </Panel>
  );
}

const today = () => new Date().toLocaleDateString("en-CA");
const num = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

function Analytics({ data, actions }: { data: Data; actions: Actions }) {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today);
  const metrics = metricsOf(data.items);
  const entries = data.items.filter((i) => i.kind === "metric").sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await actions.add({ kind: "metric", title: name, value: Number(value), date })) setValue("");
  };
  return (
    <Panel title="Analytics">
      <form onSubmit={submit} className="mb-4 flex flex-wrap gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} list="vault-metrics" placeholder="Metric, e.g. Users" aria-label="Metric" className={`${field} min-w-0 flex-1`} />
        <datalist id="vault-metrics">
          {metrics.map((m) => (
            <option key={m.name} value={m.name} />
          ))}
        </datalist>
        <input value={value} onChange={(e) => setValue(e.target.value)} type="number" step="any" placeholder="Value" aria-label="Value" className={`${field} !w-32`} />
        <input value={date} onChange={(e) => setDate(e.target.value)} type="date" aria-label="Date" className={`${field} !w-40`} />
        <button type="submit" disabled={!name.trim() || value === "" || !date || actions.busy} className={primary}>
          Log
        </button>
      </form>
      {metrics.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((m) => {
            const points = m.points.slice(-20);
            const max = Math.max(...points.map((p) => Math.abs(p.value)), 1);
            return (
              <div key={m.name} className="rounded-xl border border-[color:var(--card-border)] p-3">
                <p className={`text-[12px] ${muted}`}>{m.name}</p>
                <p className="text-2xl font-bold tabular-nums">{num(m.latest)}</p>
                <p className={`text-[12px] ${muted}`}>{m.change === null ? "First reading" : `${m.change >= 0 ? "+" : ""}${num(m.change)} since the last one`}</p>
                <div className="mt-2 flex h-12 items-end gap-0.5" role="img" aria-label={`${m.name}: ${points.map((p) => `${p.date} ${num(p.value)}`).join(", ")}`}>
                  {points.map((p, i) => (
                    <span key={i} title={`${p.date}: ${num(p.value)}`} className="max-w-4 flex-1 rounded-sm bg-[color:var(--foreground)]" style={{ height: `${Math.max(4, (Math.abs(p.value) / max) * 100)}%` }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className={`text-sm ${muted}`}>Log users, revenue, downloads or any number you want to follow.</p>
      )}
      {entries.length ? (
        <ul className="mt-4 divide-y divide-[color:var(--card-border)] text-[13px]">
          {entries.slice(0, 50).map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-1.5">
              <span className={muted}>{e.date}</span>
              <span className="min-w-0 flex-1 truncate">{e.title}</span>
              <span className="tabular-nums">{num(e.value ?? 0)}</span>
              <Remove label={`${e.title} on ${e.date}`} onClick={() => void actions.remove(e.id)} />
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}

function References({ data, actions }: { data: Data; actions: Actions }) {
  const references = data.items.filter((i) => i.kind === "reference");
  return (
    <Panel title="Reference products" aside={<Link href="/" className={secondary}>Browse the directory</Link>}>
      <AddForm kind="reference" actions={actions} titleHint="Product name" bodyHint="What to learn from it" withUrl />
      {references.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {references.map((r) => (
            <li key={r.id} className="flex items-start gap-2 rounded-lg border border-[color:var(--card-border)] p-3">
              <div className="min-w-0 flex-1">
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className="text-sm font-medium underline underline-offset-2">
                    {r.title}
                  </a>
                ) : (
                  <p className="text-sm font-medium">{r.title}</p>
                )}
                {r.body ? <p className={`mt-1 whitespace-pre-wrap break-words text-[13px] leading-5 ${muted}`}>{r.body}</p> : null}
              </div>
              <Remove label={r.title} onClick={() => void actions.remove(r.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={`text-sm ${muted}`}>Add products you want to learn from.</p>
      )}
    </Panel>
  );
}

function Analysis({ data }: { data: Data }) {
  const result = analyse(data.project, data.items, data.files);
  const lists = [
    ["What is going well", result.good],
    ["What is going wrong", result.wrong],
    ["What to do next", result.next],
  ] as const;
  return (
    <Panel title="AI analysis" aside={<Sample />}>
      <p className={`mb-4 text-[12px] ${muted}`}>Worked out from simple rules on your own entries. It is not written by AI yet.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {lists.map(([title, lines]) => (
          <div key={title}>
            <h3 className="mb-2 text-sm font-semibold">{title}</h3>
            {lines.length ? (
              <ul className={`list-disc space-y-1.5 pl-4 text-[13px] leading-5 ${muted}`}>
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className={`text-[13px] ${muted}`}>Nothing to report.</p>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Workspace({ id }: { id: string }) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/api/vault/${encodeURIComponent(id)}`;

  useEffect(() => {
    let live = true;
    api<Data>(base)
      .then((found) => live && setData(found))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [base]);

  /** Runs one change and reports whether it worked. */
  const run = async (change: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await change();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const actions: Actions = {
    busy,
    add: (draft) =>
      run(async () => {
        const { item } = await api<{ item: VaultItem }>(`${base}/items`, send("POST", draft));
        setData((d) => d && { ...d, items: [...d.items, item] });
      }),
    remove: async (itemId) => {
      await run(async () => {
        await api(`${base}/items?item=${itemId}`, { method: "DELETE" });
        setData((d) => d && { ...d, items: d.items.filter((i) => i.id !== itemId) });
      });
    },
    move: async (itemId, status) => {
      await run(async () => {
        const { item } = await api<{ item: VaultItem }>(`${base}/items`, send("PATCH", { id: itemId, status }));
        setData((d) => d && { ...d, items: d.items.map((i) => (i.id === itemId ? item : i)) });
      });
    },
    save: (change) =>
      run(async () => {
        const { project } = await api<{ project: Project }>(base, send("PATCH", change));
        setData((d) => d && { ...d, project });
      }),
    upload: async (files) => {
      await run(async () => {
        for (const file of Array.from(files)) {
          if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} is over 4 MB`);
          const form = new FormData();
          form.set("file", file);
          const saved = await api<{ file: VaultFile }>(`${base}/files`, { method: "POST", body: form });
          setData((d) => d && { ...d, files: [saved.file, ...d.files] });
        }
      });
    },
    removeFile: async (fileId) => {
      if (!window.confirm("Delete this file? This cannot be undone.")) return;
      await run(async () => {
        await api(`${base}/files?file=${fileId}`, { method: "DELETE" });
        setData((d) => d && { ...d, files: d.files.filter((f) => f.id !== fileId) });
      });
    },
  };

  const destroy = async () => {
    if (!window.confirm("Delete this project with its ideas, tasks and files? This cannot be undone.")) return;
    if (await run(async () => void (await api(base, { method: "DELETE" })))) router.push("/vault");
  };

  return (
    <Frame>
      <Link href="/vault" className={`text-[13px] ${muted} hover:underline`}>
        ← Venture Vault
      </Link>
      {error ? (
        <p role="alert" className={`${card} mt-3 p-3 text-sm`}>
          {error}
        </p>
      ) : null}
      {!data ? (
        error ? null : <p className={`mt-6 text-sm ${muted}`}>Loading…</p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <input
              key={data.project.name}
              defaultValue={data.project.name}
              maxLength={120}
              aria-label="Project name"
              onBlur={(e) => {
                const name = e.target.value.trim();
                if (name && name !== data.project.name) void actions.save({ name });
                else e.target.value = data.project.name;
              }}
              className="min-w-0 flex-1 bg-transparent text-2xl font-bold tracking-tight outline-none"
            />
            <select value={data.project.stage} onChange={(e) => void actions.save({ stage: e.target.value as Project["stage"] })} aria-label="Stage" className={`${field} !w-auto capitalize`}>
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            <Remove label="this project" onClick={() => void destroy()} />
          </div>
          <div role="tablist" aria-label="Project sections" className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {TABS.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                onClick={() => setTab(name)}
                className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] ${tab === name ? "border-[color:var(--foreground)] font-semibold" : `border-[color:var(--card-border)] ${muted}`}`}
              >
                {name}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="mt-3">
            {tab === "Overview" ? <Overview data={data} actions={actions} /> : null}
            {tab === "Ideas" ? <Ideas data={data} actions={actions} /> : null}
            {tab === "Tasks" ? <Tasks data={data} actions={actions} /> : null}
            {tab === "Files" ? <Files data={data} actions={actions} /> : null}
            {tab === "Analytics" ? <Analytics data={data} actions={actions} /> : null}
            {tab === "References" ? <References data={data} actions={actions} /> : null}
            {tab === "Analysis" ? <Analysis data={data} /> : null}
          </div>
        </>
      )}
    </Frame>
  );
}

export function VaultProject({ id }: { id: string }) {
  return <SignedIn>{() => <Workspace id={id} />}</SignedIn>;
}
