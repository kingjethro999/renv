"use client";

import { useState } from "react";
import { GitBranch, Lock, LockOpen, Plus, Trash2 } from "lucide-react";
import { decryptField, encryptField, fieldAad } from "@/lib/vault";
import type { Access, BranchView, EnvName, VariableRow } from "./types";
import { ENVS } from "./types";

export function BranchesPanel({
  repoId,
  repoDek,
  access,
  branches,
  activeBranch,
  onSelectCell,
  onReload,
  onError,
}: {
  repoId: string;
  repoDek: CryptoKey | null;
  access: Access | null;
  branches: BranchView[];
  activeBranch: string;
  onSelectCell: (branch: string, env: EnvName) => void;
  onReload: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [name, setName] = useState("");
  const [baseBranch, setBaseBranch] = useState("main");
  const [copySnapshot, setCopySnapshot] = useState(true);
  const [protectedFlag, setProtectedFlag] = useState(false);
  const [busy, setBusy] = useState(false);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = name.trim();
    if (!target) return;
    setBusy(true);
    onError(null);
    try {
      const initialVariables: Array<{
        name: string;
        filePath: string;
        environment: EnvName;
        ciphertext: string;
      }> = [];

      // Snapshot copy: decrypt with repoDek under baseBranch AAD, re-encrypt under new branch AAD.
      if (copySnapshot && repoDek) {
        for (const env of ENVS) {
          const qs = new URLSearchParams({ branch: baseBranch, environment: env });
          const res = await fetch(`/api/repos/${repoId}/variables?${qs}`);
          if (!res.ok) continue;
          const data = (await res.json()) as { variables: VariableRow[] };
          for (const v of data.variables) {
            try {
              const plain = await decryptField(
                v.ciphertext,
                repoDek,
                fieldAad(repoId, baseBranch, env, v.name)
              );
              const reCipher = await encryptField(
                plain,
                repoDek,
                fieldAad(repoId, target, env, v.name)
              );
              initialVariables.push({
                name: v.name,
                filePath: v.file_path ?? ".env",
                environment: env,
                ciphertext: reCipher,
              });
            } catch {
              /* skip variables that fail decryption */
            }
          }
        }
      }

      const res = await fetch(`/api/repos/${repoId}/branches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: target,
          baseBranch,
          protected: protectedFlag,
          initialVariables,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not create branch.");
      setName("");
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not create branch.");
    } finally {
      setBusy(false);
    }
  };

  const toggleProtection = async (b: BranchView) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repoId}/branches`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: b.name, protected: b.protected === 0 }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not update branch protection.");
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not update branch protection.");
    } finally {
      setBusy(false);
    }
  };

  const onDeleteBranch = async (branchName: string) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repoId}/branches`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: branchName }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not delete branch.");
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not delete branch.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Matrix table */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Branches x environments matrix
            </h2>
            <p className="mt-0.5 text-xs text-ink-3">
              Click any cell to open its variables. Protected branches require a
              pull request for changes.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-separate border-spacing-1.5">
            <thead>
              <tr>
                <th className="px-2 text-left text-[11px] font-medium tracking-wide text-ink-3 uppercase">
                  Branch
                </th>
                {ENVS.map((env) => (
                  <th
                    key={env}
                    className="px-2 text-center text-[11px] font-medium tracking-wide text-ink-3 uppercase"
                  >
                    {env}
                  </th>
                ))}
                <th className="px-2 text-right text-[11px] font-medium tracking-wide text-ink-3 uppercase">
                  Protection
                </th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => (
                <tr key={b.id}>
                  <td className="px-2 py-1 font-mono text-xs font-medium text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <GitBranch size={13} className="text-ink-3" />
                      {b.name}
                      {b.name === activeBranch && (
                        <span className="rounded bg-pine-soft px-1.5 py-0.5 text-[10px] text-pine-strong">
                          active
                        </span>
                      )}
                    </span>
                  </td>
                  {ENVS.map((env) => (
                    <td key={env}>
                      <button
                        type="button"
                        onClick={() => onSelectCell(b.name, env)}
                        className="press flex h-11 w-full flex-col items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:border-ink hover:text-ink"
                      >
                        <span className="tnum text-sm leading-tight font-semibold text-ink">
                          {b.counts[env]}
                        </span>
                        <span className="text-[10px] text-ink-3 uppercase">
                          vars
                        </span>
                      </button>
                    </td>
                  ))}
                  <td className="px-2 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {access === "owner" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void toggleProtection(b)}
                          className={`press inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                            b.protected === 1
                              ? "border-pine/40 bg-pine-soft text-pine-strong"
                              : "border-line bg-canvas text-ink-2 hover:border-ink"
                          }`}
                        >
                          {b.protected === 1 ? (
                            <>
                              <Lock size={11} /> Protected (PR)
                            </>
                          ) : (
                            <>
                              <LockOpen size={11} /> Direct push
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-ink-3">
                          {b.protected === 1 ? "Protected" : "Direct"}
                        </span>
                      )}
                      {access === "owner" && b.name !== "main" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onDeleteBranch(b.name)}
                          aria-label={`Delete branch ${b.name}`}
                          className="press inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-danger"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create branch */}
      <form
        onSubmit={onCreate}
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <h3 className="text-sm font-semibold text-ink">Create branch</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <div>
            <label htmlFor="branch-new" className="block text-xs font-medium text-ink-2">
              Branch name
            </label>
            <input
              id="branch-new"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="feature/billing"
              className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="branch-base" className="block text-xs font-medium text-ink-2">
              Base branch
            </label>
            <select
              id="branch-base"
              value={baseBranch}
              onChange={(e) => setBaseBranch(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-ink focus:outline-none"
            >
              {branches.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white hover:opacity-85 disabled:opacity-50"
          >
            <Plus size={15} /> Create branch
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-5 text-xs text-ink-2">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={copySnapshot}
              onChange={(e) => setCopySnapshot(e.target.checked)}
              className="rounded border-line-strong"
            />
            Copy encrypted snapshot from {baseBranch} (re-encrypted locally)
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={protectedFlag}
              onChange={(e) => setProtectedFlag(e.target.checked)}
              className="rounded border-line-strong"
            />
            Require pull request for changes
          </label>
        </div>
      </form>
    </div>
  );
}
