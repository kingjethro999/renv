"use client";

import { useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FolderOpen,
  Lock,
  Pencil,
  Plus,
  Search,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { CopyCommand } from "@/components/CopyCommand";
import { decryptField, encryptField, fieldAad } from "@/lib/vault";
import type { BranchView, EnvName, VariableRow } from "./types";
import { ENVS } from "./types";

interface ParsedPair {
  name: string;
  value: string;
}

interface StagedFile {
  id: string;
  filePath: string;
  pairs: ParsedPair[];
}

const SKIP_FOLDER_SEGMENTS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  ".expo",
  "android",
  "ios",
  ".claude",
  ".agents",
  ".windsurf",
  ".trae",
  ".hermes",
  ".impeccable",
  ".venv",
  "__pycache__",
  "vendor",
  "data",
]);

function parseEnvContent(rawText: string): ParsedPair[] {
  const seen = new Map<string, number>();
  const pairs: ParsedPair[] = [];
  for (const raw of rawText.split(/\r?\n/)) {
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
    if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(name)) continue;
    const prevIdx = seen.get(name);
    if (prevIdx !== undefined) {
      pairs[prevIdx] = { name, value };
    } else {
      seen.set(name, pairs.length);
      pairs.push({ name, value });
    }
  }
  return pairs;
}

function normalizeUploadedPath(file: File, fromFolder: boolean): string | null {
  const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
  let candidate = (rel && rel.length > 0 ? rel : file.name).replaceAll("\\", "/");
  if (fromFolder && candidate.includes("/")) {
    candidate = candidate.split("/").slice(1).join("/");
  }
  const parts = candidate.split("/").filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.some((p) => SKIP_FOLDER_SEGMENTS.has(p))) return null;

  const base = parts[parts.length - 1]!.toLowerCase();
  if (base === ".env.example" || base.endsWith(".example")) return null;
  if (fromFolder && !(base === ".env" || base.startsWith(".env."))) {
    return null;
  }
  return parts.join("/").slice(0, 120);
}

export function VariablesPanel({
  repoId,
  repoSlug,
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
  repoSlug?: string;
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");
  const [commitMsg, setCommitMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [showImport, setShowImport] = useState(false);
  const [importTab, setImportTab] = useState<"upload" | "paste">("upload");
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [importText, setImportText] = useState("");
  const [importCount, setImportCount] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const addNameInputRef = useRef<HTMLInputElement>(null);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  const slug = repoSlug || "repository";
  const safeEnv = env || "development";

  const fileList = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      set.add(r.file_path && r.file_path.trim() ? r.file_path : ".env");
    }
    if (set.size === 0) set.add(".env");
    return Array.from(set).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const f = r.file_path ?? ".env";
      if (selectedFile !== "all" && f !== selectedFile) return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !f.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, selectedFile, search]);

  const decryptRow = async (row: VariableRow): Promise<string> => {
    const cached = revealed[row.id];
    if (cached !== undefined) return cached;
    const plain = await decryptField(
      row.ciphertext,
      repoDek,
      fieldAad(repoId, branch, env, row.name)
    );
    setRevealed((prev) => ({ ...prev, [row.id]: plain }));
    return plain;
  };

  const copyRow = async (row: VariableRow) => {
    try {
      const plain = await decryptRow(row);
      await navigator.clipboard.writeText(`${row.name}=${plain}`);
      setCopiedId(row.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onError(`Could not decrypt ${row.name}.`);
    }
  };

  const startEdit = async (row: VariableRow) => {
    try {
      const plain = await decryptRow(row);
      setDraft(plain);
      setEditingId(row.id);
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
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Could not save variable.");
      }
      setEditingId(null);
      setRevealed((prev) => ({ ...prev, [row.id]: draft }));
      await onReload();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Could not save variable."
      );
    } finally {
      setBusy(false);
    }
  };

  const deleteRow = async (row: VariableRow) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repoId}/variables`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch,
          environment: env,
          filePath: row.file_path ?? ".env",
          name: row.name,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Could not delete variable.");
      }
      setArmedDeleteId(null);
      await onReload();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Could not delete variable."
      );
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
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not save variable.");
      setNewName("");
      setNewValue("");
      setCommitMsg("");
      await onReload();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Could not save variable."
      );
    } finally {
      setBusy(false);
    }
  };

  const stageFileList = async (files: FileList | File[], fromFolder: boolean) => {
    onError(null);
    const list = Array.from(files);
    const next: StagedFile[] = [];

    for (const file of list) {
      const normalizedPath = normalizeUploadedPath(file, fromFolder);
      if (!normalizedPath) continue;
      if (file.size > 512 * 1024) continue;
      const content = await file.text();
      const pairs = parseEnvContent(content);
      if (pairs.length === 0) continue;
      next.push({
        id: `${normalizedPath}-${Math.random().toString(36).slice(2, 8)}`,
        filePath: normalizedPath,
        pairs,
      });
    }

    if (next.length === 0) {
      onError(
        "No valid KEY=VALUE variables found in the selected .env file(s)."
      );
      return;
    }

    setStagedFiles((prev) => {
      const byPath = new Map(prev.map((item) => [item.filePath, item]));
      for (const item of next) byPath.set(item.filePath, item);
      return Array.from(byPath.values()).sort((a, b) =>
        a.filePath.localeCompare(b.filePath)
      );
    });
  };

  const uploadStagedFiles = async () => {
    if (stagedFiles.length === 0) return;
    setBusy(true);
    onError(null);
    setImportCount(null);
    try {
      let saved = 0;
      for (const file of stagedFiles) {
        const cleanPath = file.filePath.trim() || ".env";
        for (const pair of file.pairs) {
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
              filePath: cleanPath,
              name: pair.name,
              ciphertext,
              message: `Import ${file.pairs.length} variables into ${cleanPath}`,
            }),
          });
          if (!res.ok) {
            const data = (await res.json().catch(() => null)) as {
              error?: string;
            } | null;
            throw new Error(
              data?.error ?? `Failed importing ${pair.name} in ${cleanPath}`
            );
          }
          saved += 1;
        }
      }
      setImportCount(
        `Encrypted and uploaded ${saved} variables across ${stagedFiles.length} file(s).`
      );
      setStagedFiles([]);
      setShowImport(false);
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : "File upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const onBulkImport = async () => {
    const pairs = parseEnvContent(importText);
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
          const data = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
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
          needsQuotes
            ? `${r.name}="${plain.replaceAll('"', '\\"')}"`
            : `${r.name}=${plain}`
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

  const stagedTotalVars = stagedFiles.reduce(
    (sum, item) => sum + item.pairs.length,
    0
  );
  const folderInputProps = { webkitdirectory: "" } as Record<string, string>;

  const inputClass =
    "mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none";
  const iconBtn =
    "press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink";

  return (
    <div className="space-y-5">
      {/* Toolbar: branch selector, environment switcher, search, import/export */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Select branch"
          value={branch}
          onChange={(e) => {
            setRevealed({});
            onBranchChange(e.target.value);
          }}
          className="h-9 rounded-md border border-line bg-surface px-3 font-mono text-xs font-medium text-ink focus:border-ink focus:outline-none"
        >
          {(branches.length > 0 ? branches : [{ name: branch }]).map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>

        <div
          className="flex items-center overflow-hidden rounded-md border border-line bg-surface"
          role="tablist"
          aria-label="Environments"
        >
          {ENVS.map((e, idx) => (
            <button
              key={e}
              role="tab"
              aria-selected={env === e}
              onClick={() => {
                setRevealed({});
                onEnvChange(e);
              }}
              className={`h-9 px-3 text-xs font-medium capitalize transition-colors ${
                idx > 0 ? "border-l border-line" : ""
              } ${
                env === e
                  ? "bg-ink text-white"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink"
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
            placeholder="Filter keys or files..."
            aria-label="Filter variables"
            className="h-9 w-full rounded-md border border-line bg-surface pr-3 pl-8 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowImport((v) => !v);
              setImportTab("upload");
            }}
            className="press inline-flex h-9 items-center gap-1.5 rounded-md bg-pine px-3 text-xs font-medium text-white transition-colors hover:bg-pine-strong"
          >
            <Upload size={13} />
            Upload .env
          </button>
          <button
            type="button"
            disabled={busy || filteredRows.length === 0}
            onClick={() => void onExportEnv()}
            className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink disabled:opacity-45"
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
        <div className="overflow-hidden rounded-md border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas px-4 py-2.5">
            <div className="inline-flex overflow-hidden rounded-md border border-line bg-surface">
              <button
                type="button"
                onClick={() => setImportTab("upload")}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  importTab === "upload"
                    ? "bg-ink text-white"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                Upload from computer
              </button>
              <button
                type="button"
                onClick={() => setImportTab("paste")}
                className={`border-l border-line px-3 py-1.5 text-xs font-medium transition-colors ${
                  importTab === "paste"
                    ? "bg-ink text-white"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                Paste .env
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className={iconBtn}
              aria-label="Close bulk import"
            >
              <X size={15} />
            </button>
          </div>

          {importTab === "upload" ? (
            <div className="space-y-4 p-4">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void stageFileList(e.target.files, false);
                  }
                  e.target.value = "";
                }}
              />
              <input
                ref={folderInputRef}
                type="file"
                multiple
                className="hidden"
                {...folderInputProps}
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void stageFileList(e.target.files, true);
                  }
                  e.target.value = "";
                }}
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    void stageFileList(e.dataTransfer.files, false);
                  }
                }}
                className={`rounded-md border border-dashed px-4 py-7 text-center transition-colors ${
                  dragActive
                    ? "border-pine bg-pine-soft/40"
                    : "border-line-strong bg-canvas"
                }`}
              >
                <Upload size={20} className="mx-auto text-ink-3" />
                <p className="mt-2 text-sm font-medium text-ink">
                  Drag .env files here, or pick files or a monorepo folder
                </p>
                <p className="mt-1 text-xs text-ink-3">
                  Parsed and encrypted locally in this browser tab. Skips{" "}
                  <code className="font-mono">.env.example</code>,{" "}
                  <code className="font-mono">node_modules</code>, and{" "}
                  <code className="font-mono">.git</code>.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    <FileCode2 size={13} />
                    Choose files
                  </button>
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    <FolderOpen size={13} />
                    Choose project folder
                  </button>
                </div>
              </div>

              {stagedFiles.length > 0 && (
                <div className="space-y-3">
                  <div className="divide-y divide-line rounded-md border border-line">
                    {stagedFiles.map((file) => (
                      <div key={file.id} className="space-y-2 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileCode2 size={14} className="shrink-0 text-pine" />
                          <input
                            type="text"
                            value={file.filePath}
                            aria-label={`Target file path for ${file.filePath}`}
                            onChange={(e) => {
                              const nextPath = e.target.value;
                              setStagedFiles((prev) =>
                                prev.map((item) =>
                                  item.id === file.id
                                    ? { ...item, filePath: nextPath }
                                    : item
                                )
                              );
                            }}
                            className="h-7 min-w-[160px] flex-1 rounded border border-line bg-canvas px-2 font-mono text-xs text-ink focus:border-ink focus:outline-none"
                          />
                          <span className="tnum rounded bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-ink-2">
                            {file.pairs.length} keys
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setStagedFiles((prev) =>
                                prev.filter((item) => item.id !== file.id)
                              )
                            }
                            aria-label={`Remove ${file.filePath}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-3 hover:bg-surface-2 hover:text-ink"
                          >
                            <X size={14} />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {file.pairs.map((p) => (
                            <span
                              key={p.name}
                              className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-2"
                            >
                              {p.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setStagedFiles([])}
                      className="text-xs font-medium text-ink-3 hover:text-ink"
                    >
                      Clear staged files
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void uploadStagedFiles()}
                      className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3.5 text-xs font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
                    >
                      <Lock size={12} />
                      Encrypt &amp; upload {stagedTotalVars} variables across{" "}
                      {stagedFiles.length} file(s)
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4">
              <p className="text-xs text-ink-2">
                Paste <code className="font-mono text-ink">KEY=VALUE</code>{" "}
                lines to encrypt locally into{" "}
                <code className="font-mono text-ink">
                  {selectedFile !== "all"
                    ? selectedFile
                    : customFile.trim() || ".env"}
                </code>
                .
              </p>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={5}
                placeholder={"DATABASE_URL=postgres://...\nJWT_SECRET=supersecret"}
                className="mt-3 w-full rounded-md border border-line bg-canvas p-3 font-mono text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={busy || !importText.trim()}
                  onClick={() => void onBulkImport()}
                  className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3.5 text-xs font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
                >
                  Encrypt &amp; upload
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* GitHub-style Quick Setup when branch/environment has zero variables */}
      {rows.length === 0 && !showImport && (
        <div className="overflow-hidden rounded-md border border-line bg-surface">
          <div className="border-b border-line bg-pine-soft/40 px-5 py-4">
            <h2 className="text-base font-semibold text-ink">
              Quick setup - if you have done this before
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              This <code className="font-mono text-ink">{branch}/{env}</code>{" "}
              environment has no encrypted variables yet. Push from your
              terminal or upload <code className="font-mono text-ink">.env</code>{" "}
              files directly from your computer.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowImport(true);
                  setImportTab("upload");
                }}
                className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3 text-xs font-medium text-white transition-colors hover:bg-pine-strong"
              >
                <Upload size={13} />
                Upload .env files from computer
              </button>
              <button
                type="button"
                onClick={() => addNameInputRef.current?.focus()}
                className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
              >
                <Plus size={13} />
                Add a variable manually
              </button>
            </div>
          </div>

          <div className="divide-y divide-line">
            <div className="p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Terminal size={15} className="text-pine" />
                <span>...or bind an existing directory from your terminal</span>
              </div>
              <p className="mt-1 text-xs text-ink-2">
                Supports single <code className="font-mono">.env</code> projects
                and monorepos (e.g.{" "}
                <code className="font-mono">.env</code>,{" "}
                <code className="font-mono">admin/.env</code>,{" "}
                <code className="font-mono">mobile/.env</code>).
              </p>
              <CopyCommand
                command={`renv login --server ${origin} && renv init --repo ${slug} --branch ${branch} --env ${safeEnv} && renv push -m "initial encrypted config"`}
                className="mt-3"
              />
            </div>

            <div className="p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Lock size={15} className="text-pine" />
                <span>...or run without plaintext .env files on disk</span>
              </div>
              <CopyCommand
                command={`renv clone ${slug} --branch ${branch} --env ${safeEnv} && renv run -- npm run dev`}
                className="mt-3"
              />
            </div>
          </div>
        </div>
      )}

      {/* Multi-file sidebar + variable rows (shown once variables exist) */}
      {rows.length > 0 && (
        <div className="grid overflow-hidden rounded-md border border-line bg-surface sm:grid-cols-[220px_minmax(0,1fr)]">
          <aside
            aria-label="Configuration files"
            className="flex gap-1 overflow-x-auto border-b border-line bg-canvas/60 p-3 sm:flex-col sm:border-r sm:border-b-0"
          >
            <button
              type="button"
              onClick={() => setSelectedFile("all")}
              className={`flex shrink-0 items-center justify-between rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                selectedFile === "all"
                  ? "bg-surface text-ink ring-1 ring-line"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <span>All files</span>
              <span className="tnum font-mono text-[11px] text-ink-3">
                {rows.length}
              </span>
            </button>
            {fileList.map((f) => {
              const count = rows.filter(
                (r) => (r.file_path ?? ".env") === f
              ).length;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setSelectedFile(f);
                    setCustomFile(f);
                  }}
                  className={`flex shrink-0 items-center gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                    selectedFile === f
                      ? "bg-surface text-ink ring-1 ring-line"
                      : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                  }`}
                >
                  <FileCode2 size={13} className="shrink-0 text-ink-3" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs">
                    {f}
                  </span>
                  <span className="tnum font-mono text-[11px] text-ink-3">
                    {count}
                  </span>
                </button>
              );
            })}
          </aside>

          <div>
            {filteredRows.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-ink-2">
                No variables match your current filter
                {selectedFile !== "all" ? ` in ${selectedFile}` : ""}.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {filteredRows.map((row) => {
                  const plain = revealed[row.id];
                  const isEditing = editingId === row.id;
                  const isArmed = armedDeleteId === row.id;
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
                              onClick={() => void deleteRow(row)}
                              className="press inline-flex h-8 items-center rounded-md bg-danger px-2.5 text-xs font-medium text-white disabled:opacity-50"
                            >
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setArmedDeleteId(null)}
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
                                      delete next[row.id];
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
                              {plain !== undefined ? (
                                <EyeOff size={15} />
                              ) : (
                                <Eye size={15} />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void copyRow(row)}
                              aria-label={`Copy ${row.name} assignment`}
                              className={iconBtn}
                            >
                              {copiedId === row.id ? (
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
                              onClick={() => setArmedDeleteId(row.id)}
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
                            className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-ink focus:outline-none"
                            aria-label={`New value for ${row.name}`}
                          />
                          <div className="flex gap-2 sm:flex-col">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void saveEdit(row)}
                              className="press inline-flex h-8 items-center justify-center rounded-md bg-pine px-3.5 text-xs font-medium text-white hover:bg-pine-strong disabled:opacity-50"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="press inline-flex h-8 items-center justify-center rounded-md border border-line px-3.5 text-xs font-medium text-ink-2 hover:border-ink hover:text-ink"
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
      )}

      {/* Add variable form */}
      <form
        onSubmit={onAdd}
        className="rounded-md border border-line bg-surface p-4 sm:p-5"
      >
        <h2 className="text-sm font-medium text-ink">
          Add variable to {branch}/{env}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[180px_180px_1fr_auto] sm:items-end">
          <div>
            <label
              htmlFor="var-file"
              className="block text-xs font-medium text-ink-2"
            >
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
            <label
              htmlFor="var-name"
              className="block text-xs font-medium text-ink-2"
            >
              Name
            </label>
            <input
              ref={addNameInputRef}
              id="var-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="DATABASE_URL"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label
              htmlFor="var-value"
              className="block text-xs font-medium text-ink-2"
            >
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
            className="press inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-pine px-4 text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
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
            className="h-9 w-full rounded-md border border-line bg-canvas px-3 text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
          />
        </div>
      </form>
    </div>
  );
}
