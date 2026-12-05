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
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface text-left shadow-lift">
      {/* Window chrome */}
      <div className="flex items-center gap-3 border-b border-line bg-surface-2/60 px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#e0655a]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e8b34b]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#7fb069]" />
        </span>
        <span className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-ink">
          acme<span className="text-ink-3"> / </span>backend
        </span>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-pine-soft px-2.5 py-1 text-[0.75rem] font-semibold text-pine-strong">
          <Lock size={11} strokeWidth={2.5} />
          Private
        </span>
      </div>

      {/* Branch + environment controls */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3">
        <div
          className="flex max-w-full items-center gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Branches"
        >
          {BRANCHES.map((b, i) => (
            <button
              key={b.name}
              role="tab"
              aria-selected={i === branchIdx}
              onClick={() => pickBranch(i)}
              className={`press inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[0.8125rem] transition-colors ${
                i === branchIdx
                  ? "bg-pine text-white"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <GitBranch size={13} strokeWidth={2.25} />
              {b.name}
              {b.protected && <Lock size={11} strokeWidth={2.5} aria-label="Protected branch" />}
            </button>
          ))}
        </div>

        <div
          className="ml-auto flex items-center gap-0.5 rounded-full bg-surface-2 p-1"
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
                className={`press inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[0.8125rem] font-medium capitalize transition-all sm:px-3 ${
                  e === env
                    ? "bg-surface text-ink shadow-card"
                    : "text-ink-2 hover:text-ink"
                } ${available ? "" : "cursor-not-allowed opacity-40 hover:text-ink-2"}`}
              >
                {!available && <Lock size={11} strokeWidth={2.5} />}
                <span className="hidden sm:inline">{e}</span>
                <span className="sm:hidden">{e.slice(0, 3)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Files + values */}
      <div className="grid sm:grid-cols-[212px_minmax(0,1fr)]">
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
                className={`press flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                  active ? "bg-pine-soft text-pine-strong" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon size={16} strokeWidth={2} className="shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[0.8125rem] font-medium">
                    {f.name}
                  </span>
                  <span className="block text-[0.75rem] text-ink-3">{f.meta}</span>
                </span>
              </button>
            );
          })}
          <p className="mt-auto hidden px-3 pt-4 text-[0.75rem] leading-relaxed text-ink-3 sm:block">
            Every file is versioned, encrypted, and reviewable.
          </p>
        </aside>

        <AnimatePresence mode="wait">
          <motion.ul
            key={`${branch.name}-${env}-${file}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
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
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-mono text-[0.875rem] font-medium text-ink">
                        {row.name}
                      </span>
                      {row.secret ? (
                        <ShieldCheck
                          size={14}
                          className="shrink-0 text-pine"
                          aria-label="Encrypted on your device"
                        />
                      ) : (
                        <span className="shrink-0 text-[0.625rem] font-semibold tracking-[0.08em] text-ink-3 uppercase">
                          Public
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[0.8125rem] text-ink-2">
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
                      className="press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      {isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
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
                    className="press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-pine"
                  >
                    {copied ? (
                      <Check size={15} strokeWidth={2.5} className="text-pine" />
                    ) : (
                      <Copy size={15} strokeWidth={2.25} />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        </AnimatePresence>
      </div>

      {/* Latest commit */}
      <div className="flex items-center gap-2.5 border-t border-line bg-surface-2/50 px-4 py-3 text-[0.8125rem]">
        <GitCommitHorizontal size={16} className="shrink-0 text-pine" />
        <span className="min-w-0 flex-1 truncate font-medium text-ink">{branch.commit}</span>
        <span className="hidden shrink-0 truncate text-ink-3 xl:inline">
          {branch.author} · {branch.when}
        </span>
        <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-ink-3 sm:inline-flex">
          <ShieldCheck size={14} className="text-pine" />
          Encrypted on device
          <span aria-hidden="true">·</span>
          Illustrative demo data
        </span>
      </div>
    </div>
  );
}
