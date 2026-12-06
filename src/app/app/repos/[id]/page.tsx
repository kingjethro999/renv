"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  decryptField,
  encryptField,
  fieldAad,
  getVaultDek,
  setVaultDek,
  unlockVault,
  unwrapRepoKey,
} from "@/lib/vault";

interface Me {
  user: { id: string; email: string | null; displayName: string | null };
  vault: { setup: boolean; salt: string | null; wrappedVaultKey: string | null };
}

interface Repo {
  id: string;
  name: string;
  slug: string;
  wrapped_key: string;
  created_at: string;
}

interface VariableRow {
  id: string;
  name: string;
  ciphertext: string;
  updated_at: string;
}

type EnvName = "development" | "staging" | "production";
const ENVS: EnvName[] = ["development", "staging", "production"];

export default function RepoPage() {
  const params = useParams<{ id: string }>();
  const repoId = params.id;
  const router = useRouter();

  const [me, setMe] = useState<Me | null>(null);
  const [repo, setRepo] = useState<Repo | null>(null);
  const [repoDek, setRepoDek] = useState<CryptoKey | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [branchInput, setBranchInput] = useState("main");
  const [branch, setBranch] = useState("main");
  const [env, setEnv] = useState<EnvName>("development");
  const [rows, setRows] = useState<VariableRow[]>([]);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [copiedName, setCopiedName] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [armedDelete, setArmedDelete] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");

  const loadVariables = useCallback(async () => {
    const qs = new URLSearchParams({ branch, environment: env });
    const res = await fetch(`/api/repos/${repoId}/variables?${qs}`);
    if (!res.ok) throw new Error("Could not load variables.");
    const data = (await res.json()) as { variables: VariableRow[] };
    setRows(data.variables);
    setRevealed({});
    setEditingName(null);
    setArmedDelete(null);
  }, [repoId, branch, env]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meRes = await fetch("/api/auth/me");
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        const meData = (await meRes.json()) as Me;
        if (cancelled) return;
        setMe(meData);
        const vaultDek = getVaultDek();
        if (!vaultDek) return; // unlock form below
        const repoRes = await fetch(`/api/repos/${repoId}`);
        if (repoRes.status === 404) {
          if (!cancelled) setError("Repository not found.");
          return;
        }
        if (!repoRes.ok) throw new Error("Could not load repository.");
        const repoData = (await repoRes.json()) as { repository: Repo };
        const dek = await unwrapRepoKey(repoData.repository.wrapped_key, vaultDek);
        if (cancelled) return;
        setRepo(repoData.repository);
        setRepoDek(dek);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repoId, router]);

  useEffect(() => {
    if (!repoDek) return;
    let cancelled = false;
    const qs = new URLSearchParams({ branch, environment: env });
    fetch(`/api/repos/${repoId}/variables?${qs}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load variables.");
        return (await res.json()) as { variables: VariableRow[] };
      })
      .then((data) => {
        if (cancelled) return;
        setRows(data.variables);
        setRevealed({});
        setEditingName(null);
        setArmedDelete(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load variables.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repoDek, repoId, branch, env]);

  const onUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me?.vault.wrappedVaultKey) return;
    setError(null);
    setBusy(true);
    try {
      const vaultDek = await unlockVault(passphrase, me.vault.wrappedVaultKey);
      setVaultDek(vaultDek);
      const repoRes = await fetch(`/api/repos/${repoId}`);
      if (!repoRes.ok) throw new Error("Repository not found.");
      const repoData = (await repoRes.json()) as { repository: Repo };
      const dek = await unwrapRepoKey(repoData.repository.wrapped_key, vaultDek);
      setRepo(repoData.repository);
      setRepoDek(dek);
    } catch {
      setError("Incorrect passphrase or repository key. Vault stays locked.");
    } finally {
      setBusy(false);
    }
  };

  const decryptRow = async (row: VariableRow): Promise<string> => {
    if (!repoDek) throw new Error("Vault is locked.");
    const cached = revealed[row.name];
    if (cached !== undefined) return cached;
    const plain = await decryptField(
      row.ciphertext,
      repoDek,
      fieldAad(repoId, branch, env, row.name)
    );
    setRevealed((prev) => ({ ...prev, [row.name]: plain }));
    return plain;
  };

  const copyRow = async (row: VariableRow) => {
    try {
      const plain = await decryptRow(row);
      await navigator.clipboard.writeText(`${row.name}=${plain}`);
      setCopiedName(row.name);
      setTimeout(() => setCopiedName(null), 1600);
    } catch {
      setError(`Could not decrypt ${row.name}.`);
    }
  };

  const startEdit = async (row: VariableRow) => {
    try {
      const plain = await decryptRow(row);
      setDraft(plain);
      setEditingName(row.name);
    } catch {
      setError(`Could not decrypt ${row.name}.`);
    }
  };

  const saveEdit = async (name: string) => {
    if (!repoDek) return;
    setBusy(true);
    try {
      const ciphertext = await encryptField(
        draft,
        repoDek,
        fieldAad(repoId, branch, env, name)
      );
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch, environment: env, name, ciphertext }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not save.");
      }
      await loadVariables();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  const deleteRow = async (name: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch, environment: env, name }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not delete.");
      }
      await loadVariables();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setBusy(false);
    }
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoDek || !newName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const name = newName.trim();
      const ciphertext = await encryptField(
        newValue,
        repoDek,
        fieldAad(repoId, branch, env, name)
      );
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch, environment: env, name, ciphertext }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not save variable.");
      setNewName("");
      setNewValue("");
      await loadVariables();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save variable.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink";
  const iconBtn =
    "press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink";

  if (me && !me.vault.setup) {
    return (
      <div className="mx-auto max-w-md pt-10">
        <div className="rounded-lg border border-line bg-surface p-6 text-center">
          <p className="text-sm text-ink-2">
            Create your vault passphrase first — repositories are encrypted
            with keys only it can unwrap.
          </p>
          <Link
            href="/app"
            className="press mt-4 inline-flex rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white hover:opacity-85"
          >
            Set up vault
          </Link>
        </div>
      </div>
    );
  }

  if (!repoDek) {
    return (
      <div className="mx-auto max-w-md pt-10">
        <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
            Unlock your vault
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            Enter your vault passphrase to unwrap this repository&rsquo;s key
            in this tab. It never reaches the server.
          </p>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}
          <form onSubmit={onUnlock} className="mt-5 space-y-4">
            <div>
              <label htmlFor="vault-pass" className="block text-sm font-medium text-ink">
                Vault passphrase
              </label>
              <input
                id="vault-pass"
                type="password"
                required
                autoComplete="current-password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="press flex h-11 w-full items-center justify-center gap-2 rounded-md bg-ink text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              Unlock
            </button>
          </form>
          <Link
            href="/app"
            className="mt-4 inline-block text-sm font-medium text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink"
          >
            ← All repositories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/app"
            className="text-sm font-medium text-ink-3 underline decoration-line-strong underline-offset-4 hover:text-ink"
          >
            ← Repositories
          </Link>
          <h1 className="title mt-2 text-2xl font-semibold text-ink">
            {repo?.slug ?? "Repository"}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Values are encrypted on this device. The server stores only
            ciphertext.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setBranch(branchInput.trim() || "main");
          }}
          className="flex items-end gap-2"
        >
          <div>
            <label htmlFor="branch" className="block text-sm font-medium text-ink">
              Branch
            </label>
            <input
              id="branch"
              value={branchInput}
              onChange={(e) => setBranchInput(e.target.value)}
              className={`${inputClass} w-44 font-mono`}
              placeholder="main"
            />
          </div>
          <button
            type="submit"
            className="press inline-flex h-10 items-center rounded-md border border-line bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink"
          >
            Load
          </button>
        </form>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <span className="font-mono text-xs text-ink-3">
          {branch}
        </span>
        <div
          className="ml-auto flex items-center rounded-md border border-line bg-surface p-0.5"
          role="tablist"
          aria-label="Environments"
        >
          {ENVS.map((e) => (
            <button
              key={e}
              role="tab"
              aria-selected={env === e}
              onClick={() => setEnv(e)}
              className={`press rounded px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                env === e ? "bg-ink text-white" : "text-ink-2 hover:text-ink"
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-2">
            No variables on <span className="font-mono">{branch}</span>/
            <span className="font-mono">{env}</span> yet. Add the first one
            below.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => {
              const plain = revealed[row.name];
              const isEditing = editingName === row.name;
              const isArmed = armedDelete === row.name;
              return (
                <li key={row.id} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-sm font-medium text-ink">
                        {row.name}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[0.8125rem] text-ink-2">
                        {plain !== undefined ? (
                          plain
                        ) : (
                          <span className="masked">••••••••••••••••</span>
                        )}
                      </span>
                    </span>
                    {isArmed ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void deleteRow(row.name)}
                          className="press inline-flex h-8 items-center rounded-md bg-danger px-2.5 text-xs font-medium text-white disabled:opacity-50"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setArmedDelete(null)}
                          className={iconBtn}
                          aria-label={`Cancel delete ${row.name}`}
                        >
                          <X size={15} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            plain !== undefined
                              ? setRevealed((prev) => {
                                  const next = { ...prev };
                                  delete next[row.name];
                                  return next;
                                })
                              : void decryptRow(row).catch(() =>
                                  setError(`Could not decrypt ${row.name}.`)
                                )
                          }
                          aria-label={
                            plain !== undefined
                              ? `Hide ${row.name}`
                              : `Reveal ${row.name}`
                          }
                          className={iconBtn}
                        >
                          {plain !== undefined ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyRow(row)}
                          aria-label={`Copy ${row.name} assignment`}
                          className={iconBtn}
                        >
                          {copiedName === row.name ? (
                            <Check size={15} className="text-pine" />
                          ) : (
                            <Copy size={15} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void startEdit(row)}
                          aria-label={`Edit ${row.name}`}
                          className={iconBtn}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setArmedDelete(row.name)}
                          aria-label={`Delete ${row.name}`}
                          className={`${iconBtn} hover:text-danger`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                  {isEditing && (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={2}
                        className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-ink"
                        aria-label={`New value for ${row.name}`}
                      />
                      <div className="flex gap-2 sm:flex-col">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void saveEdit(row.name)}
                          className="press inline-flex h-9 items-center justify-center rounded-md bg-ink px-3.5 text-sm font-medium text-white hover:opacity-85 disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingName(null)}
                          className="press inline-flex h-9 items-center justify-center rounded-md border border-line px-3.5 text-sm font-medium text-ink-2 hover:border-ink hover:text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form
        onSubmit={onAdd}
        className="mt-4 rounded-lg border border-line bg-surface p-4"
      >
        <h2 className="text-sm font-medium text-ink">
          Add variable to {branch}/{env}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[220px_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="var-name" className="block text-sm font-medium text-ink">
              Name
            </label>
            <input
              id="var-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="DATABASE_URL"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="var-value" className="block text-sm font-medium text-ink">
              Value
            </label>
            <input
              id="var-value"
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="Encrypted on this device before it leaves"
              className={`${inputClass} font-mono`}
            />
          </div>
          <button
            type="submit"
            disabled={busy || !newName.trim()}
            className="press inline-flex h-10 items-center gap-1.5 rounded-md bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            <Plus size={15} /> Add
          </button>
        </div>
        <p className="mt-2.5 text-xs text-ink-3">
          The value is encrypted with this repository&rsquo;s key before it is
          sent. The server only ever stores ciphertext.
        </p>
      </form>
    </div>
  );
}
