"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { BucketAssignments, BucketSnapshot } from "@/lib/ideas/buckets";
import { postMove } from "@/lib/buckets/post-move";

type State = { snapshot?: BucketSnapshot; assignments: BucketAssignments; notes?: Record<string, string>; pending: Record<string, boolean>; error?: string };
type Store = { state: State; listeners: Set<() => void>; queued: Set<string>; versions: Record<string, number>; timer?: ReturnType<typeof setTimeout>; seed?: string };

const empty: State = { assignments: {}, pending: {} };
const stores = new Map<string, Store>();
function storeFor(userId: string) {
  let store = stores.get(userId);
  if (!store) { store = { state: empty, listeners: new Set(), queued: new Set(), versions: {} }; stores.set(userId, store); }
  return store;
}
function publish(store: Store, patch: Partial<State>) {
  store.state = { ...store.state, ...patch };
  store.listeners.forEach((listener) => listener());
}

/** Batches every idea asked for in the same tick into one read of up to 100. */
function queueLoad(userId: string, ideaId?: string) {
  const store = storeFor(userId);
  if (ideaId) store.queued.add(ideaId);
  if (store.timer) return;
  store.timer = setTimeout(async () => {
    store.timer = undefined;
    const ids = [...store.queued].slice(0, 100);
    ids.forEach((id) => store.queued.delete(id));
    const versions = Object.fromEntries(ids.map((id) => [id, store.versions[id] ?? 0]));
    try {
      const response = await fetch(`/api/buckets?ideaIds=${ids.join(",")}`, { credentials: "include", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your buckets.");
      if (data.userId !== userId) throw new Error("Account changed. Reload to see your buckets.");
      const assignments = { ...store.state.assignments };
      // A move made while this request was in flight is newer than the response.
      for (const id of ids) if ((store.versions[id] ?? 0) === versions[id]) assignments[id] = data.assignments[id] ?? null;
      const notes = { ...store.state.notes };
      for (const id of ids) notes[id] = data.notes?.[id] ?? "";
      publish(store, { assignments, notes, snapshot: { buckets: data.buckets, total: data.total, unbucketed: data.unbucketed }, error: undefined });
    } catch (error) {
      publish(store, { error: error instanceof Error ? error.message : "Could not load your buckets." });
    }
    if (store.queued.size) queueLoad(userId);
  }, 0);
}

/** Applies a server-rendered or freshly fetched directory page to the shared store. */
export function seedIdeaBuckets(userId: string, revision: string, snapshot: BucketSnapshot, assignments: BucketAssignments) {
  const store = storeFor(userId);
  if (store.seed === revision) return;
  store.seed = revision;
  const next = { ...store.state.assignments };
  for (const [id, bucket] of Object.entries(assignments)) if (!store.state.pending[id]) next[id] = bucket;
  publish(store, { snapshot, assignments: next, error: undefined });
}

async function send(url: string, method: string, body?: unknown) {
  const response = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Could not update your buckets.");
  return data;
}

/** Account-scoped buckets shared by the tabs, the idea panel and every card. */
export function useIdeaBuckets(userId: string | undefined, ideaId?: string) {
  const subscribe = useCallback((listener: () => void) => {
    if (!userId) return () => {};
    const store = storeFor(userId);
    store.listeners.add(listener);
    return () => { store.listeners.delete(listener); };
  }, [userId]);
  const state = useSyncExternalStore(subscribe, () => (userId ? storeFor(userId).state : empty), () => empty);
  const known = ideaId ? Object.hasOwn(state.assignments, ideaId) : Boolean(state.snapshot);

  useEffect(() => {
    if (!userId || !ideaId) return;
    if (!Object.hasOwn(storeFor(userId).state.assignments, ideaId)) queueLoad(userId, ideaId);
  }, [userId, ideaId]);

  /** Refreshes counts and tells the directory to refetch its list. */
  const changed = () => {
    if (!userId) return;
    queueLoad(userId);
    window.dispatchEvent(new CustomEvent("idea-bucket-changed", { detail: { userId } }));
  };
  const attempt = async <T,>(run: () => Promise<T>) => {
    if (!userId) return undefined;
    const store = storeFor(userId);
    publish(store, { error: undefined });
    try { const result = await run(); changed(); return result; }
    catch (error) { publish(store, { error: error instanceof Error ? error.message : "Could not update your buckets." }); return undefined; }
  };

  const move = async (target: string, bucketId: string | null) => {
    if (!userId) return false;
    const store = storeFor(userId);
    if (store.state.pending[target]) return false;
    store.versions[target] = (store.versions[target] ?? 0) + 1;
    publish(store, { pending: { ...store.state.pending, [target]: true } });
    const done = await attempt(async () => {
      const res = await postMove({ ideaId: target, bucketId, expectedUserId: userId });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || "Could not update your buckets.");
      publish(store, { assignments: { ...store.state.assignments, [target]: bucketId }, notes: { ...store.state.notes, [target]: "" } });
      // Reads back the reason typed, if this bucket asked for one.
      queueLoad(userId, target);
      return true;
    });
    publish(store, { pending: { ...store.state.pending, [target]: false } });
    return Boolean(done);
  };

  return {
    snapshot: state.snapshot,
    current: ideaId ? state.assignments[ideaId] ?? null : null,
    ready: known && Boolean(state.snapshot),
    note: ideaId ? state.notes?.[ideaId] ?? "" : "",
    busy: ideaId ? state.pending[ideaId] ?? false : false,
    error: state.error,
    retry: () => { if (userId) queueLoad(userId, ideaId); },
    move,
    reorder: (ids: string[]) => attempt(async () => { await send("/api/buckets/order", "PUT", { ids }); return true; }),
    create: (name: string) => attempt(async () => (await send("/api/buckets", "POST", { name })).bucket as { id: string; name: string }),
    rename: (id: string, name: string) => attempt(async () => { await send(`/api/buckets/${id}`, "PATCH", { name }); return true; }),
    remove: (id: string) => attempt(async () => {
      await send(`/api/buckets/${id}`, "DELETE");
      const store = storeFor(userId!);
      publish(store, { assignments: Object.fromEntries(Object.entries(store.state.assignments).map(([idea, bucket]) => [idea, bucket === id ? null : bucket])) });
      return true;
    }),
  };
}
