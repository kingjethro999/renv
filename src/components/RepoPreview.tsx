"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Container,
  Copy,
  Eye,
  EyeOff,
  FileBraces,
  FileKey2,
  GitBranch,
  GitCommitHorizontal,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";

type EnvName = "development" | "staging" | "production";
type FileId = "env" | "yaml" | "compose";

interface Row {
  name: string;
  value: string;
  secret?: boolean;
}

interface Branch {
  name: string;
  envs: EnvName[];
  commit: string;
  author: string;
  when: string;
  protected?: boolean;
}

const ENVS: EnvName[] = ["development", "staging", "production"];

const BRANCHES: Branch[] = [
  {
    name: "main",
    envs: ["development", "staging", "production"],
    commit: "Rotate database credentials",
    author: "maya@acme",
    when: "2h ago",
    protected: true,
  },
  {
    name: "development",
    envs: ["development", "staging"],
    commit: "Add flags for the new checkout",
    author: "you@acme",
    when: "5h ago",
  },
  {
    name: "feature/payment",
    envs: ["development", "staging"],
    commit: "Add PAYMENT_WEBHOOK_SECRET",
    author: "leo@acme",
    when: "1d ago",
  },
];

const FILES: { id: FileId; name: string; meta: string; icon: typeof FileKey2 }[] = [
  { id: "env", name: ".env", meta: "5 variables", icon: FileKey2 },
  { id: "yaml", name: "config/database.yaml", meta: "5 properties", icon: FileBraces },
  { id: "compose", name: "docker-compose.yml", meta: "3 services", icon: Container },
];

const CONTENT: Record<FileId, Record<EnvName, Row[]>> = {
  env: {
    development: [
      { name: "DATABASE_URL", value: "postgres://…@db.dev.internal:5432/app", secret: true },
      { name: "REDIS_URL", value: "redis://cache.dev.internal:6379/0", secret: true },
      { name: "JWT_SECRET", value: "••••••••••••••••", secret: true },
      { name: "NEXT_PUBLIC_API_URL", value: "https://dev.api.example.com" },
      { name: "PORT", value: "3000" },
    ],
    staging: [
      { name: "DATABASE_URL", value: "postgres://…@db.staging.internal:5432/app", secret: true },
      { name: "REDIS_URL", value: "redis://cache.staging.internal:6379/0", secret: true },
      { name: "JWT_SECRET", value: "••••••••••••••••", secret: true },
      { name: "NEXT_PUBLIC_API_URL", value: "https://staging.api.example.com" },
      { name: "PORT", value: "3000" },
    ],
    production: [
      { name: "DATABASE_URL", value: "postgres://…@db.prod.internal:5432/app", secret: true },
      { name: "REDIS_URL", value: "redis://cache.prod.internal:6379/0", secret: true },
      { name: "JWT_SECRET", value: "••••••••••••••••", secret: true },
      { name: "NEXT_PUBLIC_API_URL", value: "https://api.example.com" },
      { name: "PORT", value: "443" },
    ],
  },
  yaml: {
    development: [
      { name: "host", value: "db.dev.internal" },
      { name: "port", value: "5432" },
      { name: "username", value: "app_dev" },
      { name: "password", value: "••••••••••••", secret: true },
      { name: "pool_size", value: "10" },
    ],
    staging: [
      { name: "host", value: "db.staging.internal" },
      { name: "port", value: "5432" },
      { name: "username", value: "app_staging" },
      { name: "password", value: "••••••••••••", secret: true },
      { name: "pool_size", value: "20" },
    ],
    production: [
      { name: "host", value: "db.prod.internal" },
      { name: "port", value: "5432" },
      { name: "username", value: "app_prod" },
      { name: "password", value: "••••••••••••", secret: true },
      { name: "pool_size", value: "50" },
    ],
  },
  compose: {
    development: [
      { name: "api.build", value: "." },
      { name: "db.image", value: "postgres:17-alpine" },
      { name: "redis.image", value: "redis:8-alpine" },
    ],
    staging: [
      { name: "api.build", value: "." },
      { name: "db.image", value: "postgres:17-alpine" },
      { name: "redis.image", value: "redis:8-alpine" },
    ],
    production: [
      { name: "api.build", value: "." },
      { name: "db.image", value: "postgres:17-alpine" },
      { name: "redis.image", value: "redis:8-alpine" },
    ],
  },
};

export function RepoPreview() {
  const [branchIdx, setBranchIdx] = useState(0);
  const [env, setEnv] = useState<EnvName>("production");
  const [file, setFile] = useState<FileId>("env");
  const [hiddenPublic, setHiddenPublic] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const branch = BRANCHES[branchIdx] ?? BRANCHES[0]!;
  const rows = CONTENT[file][env];

  const pickBranch = (idx: number) => {
    setBranchIdx(idx);
    const next = BRANCHES[idx];
    if (next && !next.envs.includes(env)) {
      setEnv(next.envs[0] ?? "development");
    }
  };

  const copyRow = async (row: Row) => {
    const text = row.secret ? row.name : `${row.name}=${row.value}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard unavailable in demo context */
    }
    setCopiedKey(row.name);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div
      className="group relative overflow-hidden rounded-lg border border-line bg-surface text-left"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), rgb(14 91 58 / 0.07), transparent 70%)",
        }}
      />
      {/* Repository header */}
      <div className="flex h-11 items-center gap-2 border-b border-line px-4">
        <span className="font-mono text-sm font-medium text-ink">
          acme<span className="text-ink-3">/</span>backend
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[11px] font-medium text-ink-2">
          <Lock size={10} strokeWidth={2.5} />
          Private
        </span>
        <span className="ml-auto hidden items-center gap-1.5 font-mono text-xs text-ink-3 sm:inline-flex">
          <ShieldCheck size={13} className="text-pine" />
          encrypted on your device
        </span>
      </div>

      {/* Branch tabs + environment switch */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-2 sm:px-3">
        <div
          className="flex max-w-full items-center gap-0.5 overflow-x-auto"
          role="tablist"
          aria-label="Branches"
        >
          {BRANCHES.map((b, i) => (
            <button
              key={b.name}
              role="tab"
              aria-selected={i === branchIdx}
              onClick={() => pickBranch(i)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 px-2.5 py-2.5 font-mono text-[0.8125rem] whitespace-nowrap transition-colors ${
                i === branchIdx
                  ? "font-semibold text-ink"
                  : "text-ink-2 hover:text-ink"
              }`}
            >
              <GitBranch size={13} strokeWidth={2.25} className="text-ink-3" />
              {b.name}
              {b.protected && (
                <Lock size={11} strokeWidth={2.5} className="text-ink-3" aria-label="Protected branch" />
              )}
              {i === branchIdx && (
                <span className="absolute right-2 bottom-0 left-2 h-0.5 bg-ink" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>

        <div
          className="ml-auto flex items-center rounded-md border border-line p-0.5"
          role="tablist"
          aria-label="Environments"
        >
          {ENVS.map((e) => {
            const available = branch.envs.includes(e);
            return (
              <button
                key={e}
                role="tab"
                aria-selected={e === env}
                disabled={!available}
                title={
                  available
                    ? `${e} environment`
                    : `Production is not available on ${branch.name}`
                }
                onClick={() => setEnv(e)}
                className={`press inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  e === env
                    ? "bg-ink text-white"
                    : "text-ink-2 hover:text-ink"
                } ${available ? "" : "cursor-not-allowed opacity-40 hover:text-ink-2"}`}
              >
                {!available && <Lock size={10} strokeWidth={2.5} />}
                <span className="hidden sm:inline">{e}</span>
                <span className="sm:hidden">{e.slice(0, 3)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Files + values */}
      <div className="grid sm:grid-cols-[230px_minmax(0,1fr)]">
        <aside
          className="flex gap-1 overflow-x-auto border-b border-line px-3 py-3 sm:flex-col sm:border-r sm:border-b-0"
          aria-label="Configuration files"
        >
          {FILES.map((f) => {
            const Icon = f.icon;
            const active = f.id === file;
            return (
              <button
                key={f.id}
                onClick={() => setFile(f.id)}
                aria-pressed={active}
                className={`press flex shrink-0 items-center gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                  active ? "bg-surface-2 text-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon size={15} strokeWidth={2} className="shrink-0 text-ink-3" />
                <span className="min-w-0">
                  <span className="block truncate font-mono text-xs font-medium">
                    {f.name}
                  </span>
                  <span className="block text-[11px] text-ink-3">{f.meta}</span>
                </span>
              </button>
            );
          })}
          <p className="mt-auto hidden px-2.5 pt-4 text-[11px] leading-relaxed text-ink-3 sm:block">
            Every file is versioned, encrypted, and reviewable.
          </p>
        </aside>

        <AnimatePresence mode="wait">
          <motion.ul
            key={`${branch.name}-${env}-${file}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
            className="divide-y divide-line"
            aria-label={`Values in ${file} for ${env}`}
          >
            {rows.map((row) => {
              const key = `${file}:${env}:${row.name}`;
              const isHidden = !row.secret && hiddenPublic[key];
              const copied = copiedKey === row.name;
              return (
                <li
                  key={row.name}
                  className="group flex h-11 items-center gap-3 px-4 transition-colors hover:bg-surface-2/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-mono text-[0.8125rem] font-medium text-ink">
                        {row.name}
                      </span>
                      {row.secret ? (
                        <ShieldCheck
                          size={13}
                          className="shrink-0 text-pine"
                          aria-label="Encrypted on your device"
                        />
                      ) : (
                        <span className="shrink-0 text-[10px] font-medium tracking-[0.06em] text-ink-3 uppercase">
                          Public
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[0.75rem] text-ink-3">
                      {row.secret ? (
                        <span className="masked">{row.value}</span>
                      ) : isHidden ? (
                        <span className="masked">••••••••••</span>
                      ) : (
                        row.value
                      )}
                    </span>
                  </span>

                  {!row.secret && (
                    <button
                      type="button"
                      onClick={() =>
                        setHiddenPublic((h) => ({ ...h, [key]: !h[key] }))
                      }
                      aria-label={isHidden ? `Reveal ${row.name}` : `Hide ${row.name}`}
                      className="press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      {isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyRow(row)}
                    aria-label={
                      row.secret
                        ? `Copy variable name ${row.name}`
                        : `Copy ${row.name} assignment`
                    }
                    className="press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    {copied ? (
                      <Check size={14} strokeWidth={2.5} className="text-pine" />
                    ) : (
                      <Copy size={14} strokeWidth={2} />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        </AnimatePresence>
      </div>

      {/* Latest commit */}
      <div className="flex h-10 items-center gap-2 border-t border-line px-4 text-[0.8125rem]">
        <GitCommitHorizontal size={14} className="shrink-0 text-pine" />
        <span className="min-w-0 flex-1 truncate font-medium text-ink">{branch.commit}</span>
        <span className="hidden shrink-0 truncate text-ink-3 xl:inline">
          {branch.author} · {branch.when}
        </span>
        <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-3">
          illustrative demo data
        </span>
      </div>
    </div>
  );
}
