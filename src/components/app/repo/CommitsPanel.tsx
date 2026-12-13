"use client";

import { useState } from "react";
import { GitCommitHorizontal, RotateCcw } from "lucide-react";
import type { CommitChange, CommitRow } from "./types";

export function CommitsPanel({
  repoId,
  commits,
  onReload,
  onError,
}: {
  repoId: string;
  commits: CommitRow[];
  onReload: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [armedId, setArmedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rollback = async (commitId: string) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repoId}/commits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commitId }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Rollback failed.");
      setArmedId(null);
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Rollback failed.");
    } finally {
      setBusy(false);
    }
  };

  if (commits.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-12 text-center text-sm text-ink-2">
        No commits recorded yet. Every variable addition, edit, deletion, or
        merged pull request creates an append-only commit here.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <ul className="divide-y divide-line">
        {commits.map((c) => {
          let changes: CommitChange[] = [];
          try {
            changes = JSON.parse(c.changes_json) as CommitChange[];
          } catch {
            changes = [];
          }
          const armed = armedId === c.id;
          return (
            <li key={c.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <GitCommitHorizontal size={15} className="shrink-0 text-pine" />
                    <span className="font-medium text-ink">{c.message}</span>
                    <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-2">
                      {c.short_sha}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-3">
                    {c.author_email ?? "member"} · {c.branch}/{c.environment} ·{" "}
                    {new Date(c.created_at).toLocaleString()}
                  </p>
                  {changes.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {changes.map((ch, i) => (
                        <span
                          key={`${ch.name}-${i}`}
                          className="inline-flex items-center gap-1 rounded border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-2"
                        >
                          <span className="font-semibold text-pine">
                            {ch.action === "add"
                              ? "+"
                              : ch.action === "delete"
                                ? "-"
                                : "~"}
                          </span>
                          {ch.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {armed ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void rollback(c.id)}
                        className="press inline-flex h-8 items-center rounded-md bg-ink px-3 text-xs font-medium text-white disabled:opacity-50"
                      >
                        Confirm rollback
                      </button>
                      <button
                        type="button"
                        onClick={() => setArmedId(null)}
                        className="press inline-flex h-8 items-center rounded-md border border-line px-2.5 text-xs font-medium text-ink-2"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setArmedId(c.id)}
                      className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 text-xs font-medium text-ink-2 transition-colors hover:border-ink hover:text-ink"
                    >
                      <RotateCcw size={12} />
                      Rollback
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
