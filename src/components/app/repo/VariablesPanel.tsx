"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { decryptField, encryptField, fieldAad } from "@/lib/vault";
import type { BranchView, EnvName, VariableRow } from "./types";
import { ENVS } from "./types";

const PRESET_FILES = [".env", "config/database.yaml", "docker-compose.yml"];

export function VariablesPanel({
  repoId,
  repoDek,
  branch,
  onBranchChange,
  branches,
  env,
  onEnvChange,
  rows,
  onReload,
  onError,
}: {
  repoId: string;
  repoDek: CryptoKey;
  branch: string;
  onBranchChange: (b: string) => void;
  branches: BranchView[];
  env: EnvName;
  onEnvChange: (e: EnvName) => void;
  rows: VariableRow[];
  onReload: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [selectedFile, setSelectedFile] = useState<string>("all");
  const [customFile, setCustomFile] = useState(".env");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [copiedName, setCopiedName] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [armedDelete, setArmedDelete] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");
  const [commitMsg, setCommitMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importCount, setImportCount] = useState<string | null>(null);

  const fileList = useMemo(() => {
    const set = new Set<string>(PRESET_FILES);
    for (const r of rows) {
      if (r.file_path) set.add(r.file_path);
    }
    return Array.from(set);
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const f = r.file_path ?? ".env";
      if (selectedFile !== "all" && f !== selectedFile) return false;
      if (q && !r.name.toLowerCase().includes(q) && !f.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rows, selectedFile, search]);

  const decryptRow = async (row: VariableRow): Promise<string> => {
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
      onError(`Could not decrypt ${row.name}.`);
    }
  };

  const startEdit = async (row: VariableRow) => {
    try {
      const plain = await decryptRow(row);
      setDraft(plain);
      setEditingName(row.name);
    } catch {
      onError(`Could not decrypt ${row.name}.`);
    }
  };

  const saveEdit = async (row: VariableRow) => {
    setBusy(true);
    onError(null);
    try {
      const ciphertext = await encryptField(
        draft,
        repoDek,
        fieldAad(repoId, branch, env, row.name)
      );
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch,
          environment: env,
          filePath: row.file_path ?? ".env",
          name: row.name,
          ciphertext,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not save variable.");
      }
      setEditingName(null);
      setRevealed((prev) => ({ ...prev, [row.name]: draft }));
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not save variable.");
    } finally {
      setBusy(false);
    }
  };

  const deleteRow = async (name: string) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch, environment: env, name }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not delete variable.");
      }
      setArmedDelete(null);
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not delete variable.");
    } finally {
      setBusy(false);
    }
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    onError(null);
    try {
      const name = newName.trim();
      const targetFile =
        selectedFile !== "all" ? selectedFile : customFile.trim() || ".env";
      const ciphertext = await encryptField(
        newValue,
        repoDek,
        fieldAad(repoId, branch, env, name)
      );
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch,
          environment: env,
          filePath: targetFile,
          name,
          ciphertext,
          ...(commitMsg.trim() ? { message: commitMsg.trim() } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not save variable.");
      setNewName("");
      setNewValue("");
      setCommitMsg("");
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not save variable.");
    } finally {
      setBusy(false);
    }
  };

  const onBulkImport = async () => {
    const lines = importText.split(/\r?\n/);
    const pairs: Array<{ name: string; value: string }> = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const name = line.slice(0, eq).trim().replace(/^export\s+/, "");
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (/^[A-Za-z_][A-Za-z0-9_.]*$/.test(name)) {
        pairs.push({ name, value });
      }
    }
    if (pairs.length === 0) {
      onError("No valid KEY=VALUE lines found to import.");
      return;
    }

    setBusy(true);
    onError(null);
    setImportCount(null);
    try {
      const targetFile =
        selectedFile !== "all" ? selectedFile : customFile.trim() || ".env";
      let saved = 0;
      for (const pair of pairs) {
        const ciphertext = await encryptField(
          pair.value,
          repoDek,
          fieldAad(repoId, branch, env, pair.name)
        );
        const res = await fetch(`/api/repos/${repoId}/variables`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            branch,
            environment: env,
            filePath: targetFile,
            name: pair.name,
            ciphertext,
            message: `Import ${pairs.length} variables into ${targetFile}`,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? `Failed importing ${pair.name}`);
        }
        saved += 1;
      }
      setImportCount(`Encrypted and uploaded ${saved} variables.`);
      setImportText("");
      setShowImport(false);
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Bulk import failed.");
    } finally {
      setBusy(false);
    }
  };

  const onExportEnv = async () => {
    setBusy(true);
    onError(null);
    try {
      const lines: string[] = [];
      for (const r of filteredRows) {
        const plain = await decryptRow(r);
        const needsQuotes = /\s|#/.test(plain);
        lines.push(
          needsQuotes ? `${r.name}="${plain.replaceAll('"', '\\"')}"` : `${r.name}=${plain}`
        );
      }
      const blob = new Blob([lines.join("\n") + "\n"], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${branch}.${env}.env`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onError("Could not decrypt all variables for export.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";
  const iconBtn =
    "press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink";

  return (
    <div className="space-y-4">
      {/* Toolbar: branch selector, environment switcher, search, import/export */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Select branch"
          value={branch}
          onChange={(e) => {
            setRevealed({});
            onBranchChange(e.target.value);
          }}
          className="h-9 rounded-lg border border-line bg-surface px-3 font-mono text-xs font-medium text-ink focus:border-ink focus:outline-none"
        >
          {(branches.length > 0 ? branches : [{ name: branch }]).map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>

        <div
          className="flex items-center rounded-lg border border-line bg-surface p-0.5"
          role="tablist"
          aria-label="Environments"
        >
          {ENVS.map((e) => (
            <button
              key={e}
              role="tab"
              aria-selected={env === e}
              onClick={() => {
                setRevealed({});
                onEnvChange(e);
              }}
              className={`press rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                env === e ? "bg-ink text-white" : "text-ink-2 hover:text-ink"
              }`}
            >
              {e}
            </button>
          ))}
        </div>

        <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter keys..."
            aria-label="Filter variables"
            className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-8 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
          >
            <Upload size={13} />
            Import .env
          </button>
          <button
            type="button"
            disabled={busy || filteredRows.length === 0}
            onClick={() => void onExportEnv()}
            className="press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink disabled:opacity-45"
          >
            <Download size={13} />
            Export .env
          </button>
        </div>
      </div>

      {importCount && (
        <p role="status" className="font-mono text-xs text-pine">
          {importCount}
        </p>
      )}

      {showImport && (
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-ink">
              Paste .env lines (encrypted locally before upload)
            </h3>
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className={iconBtn}
              aria-label="Close bulk import"
            >
              <X size={15} />
            </button>
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={5}
            placeholder={"DATABASE_URL=postgres://...\nJWT_SECRET=supersecret"}
            className="mt-3 w-full rounded-lg border border-line bg-canvas p-3 font-mono text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
          />
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy || !importText.trim()}
              onClick={() => void onBulkImport()}
              className="press inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-medium text-white hover:opacity-85 disabled:opacity-50"
            >
              Encrypt & upload
            </button>
          </div>
        </div>
      )}

      {/* Multi-file sidebar + variable rows */}
      <div className="grid overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-[210px_minmax(0,1fr)]">
        <aside
          aria-label="Configuration files"
          className="flex gap-1 overflow-x-auto border-b border-line bg-canvas/60 p-3 sm:flex-col sm:border-r sm:border-b-0"
        >
          <button
            type="button"
            onClick={() => setSelectedFile("all")}
            className={`flex shrink-0 items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
              selectedFile === "all"
                ? "bg-surface text-ink ring-1 ring-line"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <span>All files</span>
            <span className="tnum font-mono text-[11px] text-ink-3">{rows.length}</span>
          </button>
          {fileList.map((f) => {
            const count = rows.filter((r) => (r.file_path ?? ".env") === f).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setSelectedFile(f);
                  setCustomFile(f);
                }}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  selectedFile === f
                    ? "bg-surface text-ink ring-1 ring-line"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <FileCode2 size={13} className="shrink-0 text-ink-3" />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{f}</span>
                <span className="tnum font-mono text-[11px] text-ink-3">{count}</span>
              </button>
            );
          })}
        </aside>

        <div>
          {filteredRows.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-ink-2">
              No variables on <span className="font-mono">{branch}</span>/
              <span className="font-mono">{env}</span>
              {selectedFile !== "all" ? ` in ${selectedFile}` : ""}. Add one below.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filteredRows.map((row) => {
                const plain = revealed[row.name];
                const isEditing = editingName === row.name;
                const isArmed = armedDelete === row.name;
                return (
                  <li key={row.id} className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-mono text-sm font-medium text-ink">
                            {row.name}
                          </span>
                          <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-3">
                            {row.file_path ?? ".env"}
                          </span>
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
                                    onError(`Could not decrypt ${row.name}.`)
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
                          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-ink focus:outline-none"
                          aria-label={`New value for ${row.name}`}
                        />
                        <div className="flex gap-2 sm:flex-col">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void saveEdit(row)}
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
      </div>

      {/* Add variable form */}
      <form
        onSubmit={onAdd}
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <h2 className="text-sm font-medium text-ink">
          Add variable to {branch}/{env}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[180px_180px_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="var-file" className="block text-xs font-medium text-ink-2">
              File path
            </label>
            <input
              id="var-file"
              value={selectedFile !== "all" ? selectedFile : customFile}
              onChange={(e) => {
                setSelectedFile("all");
                setCustomFile(e.target.value);
              }}
              placeholder=".env"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="var-name" className="block text-xs font-medium text-ink-2">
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
            <label htmlFor="var-value" className="block text-xs font-medium text-ink-2">
              Value (encrypted locally)
            </label>
            <input
              id="var-value"
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="Encrypted on this device before upload"
              className={`${inputClass} font-mono`}
            />
          </div>
          <button
            type="submit"
            disabled={busy || !newName.trim()}
            className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            <Plus size={15} /> Commit
          </button>
        </div>
        <div className="mt-3">
          <input
            type="text"
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            placeholder="Optional commit message (defaults to Add/Update variable)"
            aria-label="Commit message"
            className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
          />
        </div>
      </form>
    </div>
  );
}
