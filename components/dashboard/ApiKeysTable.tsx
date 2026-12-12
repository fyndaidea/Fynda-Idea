"use client";

import { Check, Copy, KeyRound } from "lucide-react";
import { formatDate, type ApiKeyRow } from "@/components/dashboard/ApiKeysContent";
import { ShimmerBlock } from "@/components/ui/Shimmer";
import { btnPrimaryClass, btnSecondaryClass, panelClass } from "@/lib/ui-classes";

export function ApiKeysTable({
  mcpUrl,
  copied,
  onCopyUrl,
  apiKeys,
  loading,
  accessLabel,
  onCreate,
  onPermissions,
  onRevoke,
  onDelete,
}: {
  mcpUrl: string;
  copied: boolean;
  onCopyUrl: () => void;
  apiKeys: ApiKeyRow[];
  loading: boolean;
  accessLabel: (key: ApiKeyRow) => string;
  onCreate: () => void;
  onPermissions: (key: ApiKeyRow) => void;
  onRevoke: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const link = "text-xs font-semibold hover:underline";

  return (
    <section className={`${panelClass} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-[color:var(--card-border)] bg-[color:var(--card-muted)] px-4 py-3">
        <span className="dash-kicker">MCP URL</span>
        <code className="min-w-0 flex-1 basis-48 truncate font-mono text-xs">{mcpUrl || "…"}</code>
        <button type="button" onClick={onCopyUrl} disabled={!mcpUrl} className={`${btnSecondaryClass} gap-2`}>
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? "Copied" : "Copy URL"}
        </button>
        <button type="button" onClick={onCreate} disabled={loading} className={btnPrimaryClass}>
          Create key
        </button>
      </div>
      <p className="px-4 py-3 text-xs text-[color:var(--muted)]">
        Paste the URL into Claude or any MCP client, and authenticate with OAuth or a Bearer sk_live_… key. Secrets are hashed
        after creation, so copy the full key when it’s shown.
      </p>

      {loading ? (
        <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading API keys">
          <ShimmerBlock className="h-14 w-full" rounded="rounded-xl" />
          <ShimmerBlock className="h-14 w-full" rounded="rounded-xl" />
        </div>
      ) : apiKeys.length === 0 ? (
        <div className="border-t border-[color:var(--card-border)] px-4 py-10 text-center">
          <KeyRound className="mx-auto h-5 w-5 text-[color:var(--muted-2)]" aria-hidden />
          <p className="mt-3 text-sm text-[color:var(--muted)]">No API keys yet.</p>
          <button type="button" onClick={onCreate} className="mt-3 text-sm font-semibold text-[color:var(--accent)] hover:underline">
            Create your first key →
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="text-xs text-[color:var(--muted)]">
              <tr className="border-t border-[color:var(--card-border)]">
                {["Name", "Status", "Access", "Requests", "Created", "Last used", "Actions"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--card-border)] border-t border-[color:var(--card-border)]">
              {apiKeys.map((key) => (
                <tr key={key.id}>
                  <td className="px-4 py-3">
                    <span className="block font-semibold">{key.name}</span>
                    <code className="font-mono text-xs text-[color:var(--muted)]">{key.keyPreview}</code>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                        key.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-[color:var(--card-muted)] text-[color:var(--muted)]",
                      ].join(" ")}
                    >
                      {key.status}
                    </span>
                  </td>
                  <td className="max-w-[14rem] truncate px-4 py-3 text-xs" title={accessLabel(key)}>{accessLabel(key)}</td>
                  <td className="px-4 py-3 tabular-nums">{key.usage}</td>
                  <td className="px-4 py-3 text-xs">{formatDate(key.created)}</td>
                  <td className="px-4 py-3 text-xs">{key.lastUsed ? formatDate(key.lastUsed) : "Never"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className={link} onClick={() => onPermissions(key)}>Permissions</button>
                      {key.status === "Active" ? (
                        <button type="button" className={link} onClick={() => onRevoke(key.id)}>Revoke</button>
                      ) : null}
                      <button type="button" className={`${link} text-red-600`} onClick={() => onDelete(key.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
