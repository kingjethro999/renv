"use client";

import { useState } from "react";
import { Check, GitPullRequest, Plus, X } from "lucide-react";
import { encryptField, fieldAad } from "@/lib/vault";
import type {
  Access,
  BranchView,
  CommitChange,
  EnvName,
  PullRequestRow,
} from "./types";
import { ENVS } from "./types";

export function PullRequestsPanel({
  repoId,
  repoDek,
  access,
  branches,
  pullRequests,
  onReload,
  onError,
}: {
  repoId: string;
  repoDek: CryptoKey;
  access: Access | null;
  branches: BranchView[];
  pullRequests: PullRequestRow[];
  onReload: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sourceBranch, setSourceBranch] = useState("development");
  const [targetBranch, setTargetBranch] = useState("main");
  const [environment, setEnvironment] = useState<EnvName>("production");
  const [varAction, setVarAction] = useState<"add" | "update" | "delete">("add");
  const [varName, setVarName] = useState("");
  const [varValue, setVarValue] = useState("");
  const [busy, setBusy] = useState(false);

  const onCreatePr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !varName.trim()) return;
    setBusy(true);
    onError(null);
    try {
      const name = varName.trim();
      const ciphertext =
        varAction === "delete"
          ? null
          : await encryptField(
              varValue,
              repoDek,
              fieldAad(repoId, targetBranch, environment, name)
            );
      const res = await fetch(`/api/repos/${repoId}/pull-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          sourceBranch,
          targetBranch,
          environment,
          changes: [
            {
              action: varAction,
              name,
              filePath: ".env",
              ciphertext,
            },
          ],
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not create pull request.");
      setTitle("");
      setDescription("");
      setVarName("");
      setVarValue("");
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not create pull request.");
    } finally {
      setBusy(false);
    }
  };

  const act = async (prId: string, action: "approve" | "merge" | "close") => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repoId}/pull-requests/${prId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? `Could not ${action} PR.`);
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : `Could not ${action} PR.`);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";

  return (
    <div className="space-y-6">
      {/* PR list */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {pullRequests.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-ink-2">
            No pull requests yet. Propose an encrypted change below for
            protected branches.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {pullRequests.map((pr) => {
              let changes: CommitChange[] = [];
              try {
                changes = JSON.parse(pr.changes_json) as CommitChange[];
              } catch {
                changes = [];
              }
              return (
                <li key={pr.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <GitPullRequest size={16} className="text-ink" />
                        <span className="font-medium text-ink">{pr.title}</span>
                        <span className="font-mono text-xs text-ink-3">
                          #{pr.number}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${
                            pr.status === "merged"
                              ? "bg-pine-soft text-pine-strong"
                              : pr.status === "approved"
                                ? "bg-ink text-white"
                                : pr.status === "closed"
                                  ? "bg-surface-2 text-ink-3"
                                  : "border border-line bg-canvas text-ink-2"
                          }`}
                        >
                          {pr.status}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-3">
                        {pr.author_email ?? "member"} proposes{" "}
                        {pr.source_branch} -&gt; {pr.target_branch} ({pr.environment})
                      </p>
                      {pr.description && (
                        <p className="mt-2 text-sm text-ink-2">{pr.description}</p>
                      )}
                      <div className="mt-3 space-y-1.5">
                        {changes.map((ch, idx) => (
                          <div
                            key={`${ch.name}-${idx}`}
                            className="flex items-center gap-2 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs"
                          >
                            <span className="font-bold text-pine">
                              {ch.action === "add"
                                ? "+"
                                : ch.action === "delete"
                                  ? "-"
                                  : "~"}
                            </span>
                            <span className="text-ink">{ch.name}</span>
                            <span className="masked ml-auto text-ink-3">
                              {ch.action === "delete" ? "deleted" : "••••••••••••"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {(pr.status === "open" || pr.status === "approved") && (
                      <div className="flex flex-wrap items-center gap-2">
                        {pr.status === "open" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void act(pr.id, "approve")}
                            className="press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink hover:border-ink disabled:opacity-50"
                          >
                            <Check size={13} /> Approve
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={
                            busy ||
                            (pr.status !== "approved" && access !== "owner")
                          }
                          onClick={() => void act(pr.id, "merge")}
                          className="press inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-medium text-white hover:opacity-85 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-3"
                        >
                          <GitPullRequest size={13} /> Merge
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void act(pr.id, "close")}
                          aria-label={`Close PR #${pr.number}`}
                          className="press inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-3 hover:border-ink hover:text-ink"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Propose PR form */}
      <form
        onSubmit={onCreatePr}
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <h3 className="text-sm font-semibold text-ink">
          Open configuration pull request
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pr-title" className="block text-xs font-medium text-ink-2">
              Title
            </label>
            <input
              id="pr-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add PAYMENT_WEBHOOK_SECRET for billing"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="pr-desc" className="block text-xs font-medium text-ink-2">
              Reason (visible to reviewers without decryption)
            </label>
            <input
              id="pr-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Needed by the Stripe webhook handler"
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="pr-src" className="block text-xs font-medium text-ink-2">
              Source branch
            </label>
            <input
              id="pr-src"
              value={sourceBranch}
              onChange={(e) => setSourceBranch(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="pr-tgt" className="block text-xs font-medium text-ink-2">
              Target branch
            </label>
            <select
              id="pr-tgt"
              value={targetBranch}
              onChange={(e) => setTargetBranch(e.target.value)}
              className={`${inputClass} font-mono`}
            >
              {(branches.length > 0 ? branches : [{ name: "main" }]).map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pr-env" className="block text-xs font-medium text-ink-2">
              Environment
            </label>
            <select
              id="pr-env"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as EnvName)}
              className={`${inputClass} capitalize`}
            >
              {ENVS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-[120px_200px_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="pr-action" className="block text-xs font-medium text-ink-2">
              Action
            </label>
            <select
              id="pr-action"
              value={varAction}
              onChange={(e) =>
                setVarAction(e.target.value as "add" | "update" | "delete")
              }
              className={inputClass}
            >
              <option value="add">Add</option>
              <option value="update">Update</option>
              <option value="delete">Delete</option>
            </select>
          </div>
          <div>
            <label htmlFor="pr-var" className="block text-xs font-medium text-ink-2">
              Variable name
            </label>
            <input
              id="pr-var"
              required
              value={varName}
              onChange={(e) => setVarName(e.target.value)}
              placeholder="PAYMENT_WEBHOOK_SECRET"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="pr-val" className="block text-xs font-medium text-ink-2">
              Value (encrypted locally)
            </label>
            <input
              id="pr-val"
              disabled={varAction === "delete"}
              value={varValue}
              onChange={(e) => setVarValue(e.target.value)}
              placeholder={
                varAction === "delete"
                  ? "No value required for deletion"
                  : "Encrypted before upload"
              }
              className={`${inputClass} font-mono disabled:bg-canvas`}
            />
          </div>
          <button
            type="submit"
            disabled={busy || !title.trim() || !varName.trim()}
            className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white hover:opacity-85 disabled:opacity-50"
          >
            <Plus size={15} /> Open PR
          </button>
        </div>
      </form>
    </div>
  );
}
