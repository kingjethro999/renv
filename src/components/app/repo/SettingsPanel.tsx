"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Terminal, Trash2 } from "lucide-react";
import { CopyCommand } from "@/components/CopyCommand";
import type { Access, EnvName, Repo } from "./types";

export function SettingsPanel({
  repo,
  access,
  branch,
  env,
  onError,
}: {
  repo: Repo;
  access: Access | null;
  branch: string;
  env: EnvName;
  onError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const [confirmSlug, setConfirmSlug] = useState("");
  const [busy, setBusy] = useState(false);

  const configSnippet = JSON.stringify(
    {
      repository: repo.slug,
      branch,
      environment: env,
      files: [".env"],
    },
    null,
    2
  );

  const onDeleteRepo = async () => {
    if (confirmSlug !== repo.slug) return;
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repo.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not delete repository.");
      }
      router.push("/app");
      router.refresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not delete repository.");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-medium text-ink">
          <Terminal size={16} className="text-pine" /> CLI workspace binding
        </h2>
        <p className="mt-1.5 text-sm text-ink-2">
          Bind a local project folder to this repository and run processes with
          injected secrets.
        </p>

        <div className="mt-4 space-y-2.5">
          <CopyCommand command={`renv clone ${repo.slug}`} />
          <CopyCommand command={`renv env switch ${env} && renv pull`} />
          <CopyCommand command="renv run -- npm run dev" dark />
        </div>

        <div className="mt-5">
          <p className="font-mono text-xs text-ink-3">.renv/config.json</p>
          <pre className="mt-1.5 overflow-x-auto rounded-lg border border-line bg-canvas p-3.5 font-mono text-xs text-ink">
            {configSnippet}
          </pre>
        </div>
      </section>

      {access === "owner" && (
        <section className="rounded-xl border border-danger/30 bg-surface p-4 sm:p-6">
          <h2 className="flex items-center gap-2 font-medium text-danger">
            <Trash2 size={16} /> Danger zone
          </h2>
          <p className="mt-1.5 text-sm text-ink-2">
            Deleting <code className="font-mono text-ink">{repo.slug}</code>{" "}
            permanently removes all encrypted variables, branches, commits, pull
            requests, and key shares.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="delete-confirm" className="block text-xs font-medium text-ink-2">
                Type <code className="font-mono text-ink">{repo.slug}</code> to confirm
              </label>
              <input
                id="delete-confirm"
                value={confirmSlug}
                onChange={(e) => setConfirmSlug(e.target.value)}
                placeholder={repo.slug}
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-danger focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={busy || confirmSlug !== repo.slug}
              onClick={() => void onDeleteRepo()}
              className="press inline-flex h-10 items-center justify-center rounded-lg bg-danger px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              Delete repository
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
