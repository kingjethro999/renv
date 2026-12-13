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
  KeyRound,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { DecryptedText } from "./fx/DecryptedText";
import { SpotlightCard } from "./fx/SpotlightCard";

type EnvName = "development" | "staging" | "production";
type FileId = "env" | "yaml" | "compose";

interface Row {
  name: string;
  value: string;
  ciphertext?: string;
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
      {
        name: "DATABASE_URL",
        value: "postgres://app_dev:demo_pass@db.dev.internal:5432/app",
        ciphertext: "enc:v1$8rK2mP9qW1$4xN7cV2z$mQ9pL4sT8vB1nR6yK3wJ",
        secret: true,
      },
      {
        name: "REDIS_URL",
        value: "redis://cache.dev.internal:6379/0",
        ciphertext: "enc:v1$3tY6bN0hF5$9dC4kM1p$vZ8xQ2wE5rT7yU9iO0pA",
        secret: true,
      },
      {
        name: "JWT_SECRET",
        value: "demo_dev_jwt_key_7f4a9c2e1b8d",
        ciphertext: "enc:v1$7uJ1kM5nP9$2wS8xE3q$aZ4cV6bN8mK0jH2gF5dS",
        secret: true,
      },
      { name: "NEXT_PUBLIC_API_URL", value: "https://dev.api.example.com" },
      { name: "PORT", value: "3000" },
    ],
    staging: [
      {
        name: "DATABASE_URL",
        value: "postgres://app_stg:demo_pass@db.staging.internal:5432/app",
        ciphertext: "enc:v1$5gH8jK2lM4$6nB1vC9x$zA3sD5fG7hJ9kL1mN4pQ",
        secret: true,
      },
      {
        name: "REDIS_URL",
        value: "redis://cache.staging.internal:6379/0",
        ciphertext: "enc:v1$2qW4eR6tY8$0uI2oP4a$sD6fG8hJ0kL2zX4cV6bN",
        secret: true,
      },
      {
        name: "JWT_SECRET",
        value: "demo_stg_jwt_key_9e2c4a1d6f8b",
        ciphertext: "enc:v1$9pO7iU5yT3$1rE3wQ5z$xC7vB9nM1aS3dF5gH7jK",
        secret: true,
      },
      { name: "NEXT_PUBLIC_API_URL", value: "https://staging.api.example.com" },
      { name: "PORT", value: "3000" },
    ],
    production: [
      {
        name: "DATABASE_URL",
        value: "locked",
        ciphertext: "enc:v1$4mN6bV8cX0$3zL5kJ7h$gF9dS1aP3oI5uY7tR9eW",
        secret: true,
      },
      {
        name: "REDIS_URL",
        value: "locked",
        ciphertext: "enc:v1$6yT4rE2wQ0$8pO6iU4y$tR2eW0qA9sD7fG5hJ3kL",
        secret: true,
      },
      {
        name: "JWT_SECRET",
        value: "locked",
        ciphertext: "enc:v1$1aS3dF5gH7$9jK1lZ3x$cV5bN7mQ9wE1rT3yU5iO",
        secret: true,
      },
      { name: "NEXT_PUBLIC_API_URL", value: "https://api.example.com" },
      { name: "PORT", value: "443" },
    ],
  },
  yaml: {
    development: [
      { name: "host", value: "db.dev.internal" },
      { name: "port", value: "5432" },
      { name: "username", value: "app_dev" },
      {
        name: "password",
        value: "demo_dev_db_secret",
        ciphertext: "enc:v1$5bN7mK9jH1$2gF4dS6a$pO8iU0yT2rE4wQ6zX8cV",
        secret: true,
      },
      { name: "pool_size", value: "10" },
    ],
    staging: [
      { name: "host", value: "db.staging.internal" },
      { name: "port", value: "5432" },
      { name: "username", value: "app_staging" },
      {
        name: "password",
        value: "demo_stg_db_secret",
        ciphertext: "enc:v1$9lK7jH5gF3$1dS9aP7o$iU5yT3rE1wQ9zX7cV5bN",
        secret: true,
      },
      { name: "pool_size", value: "20" },
    ],
    production: [
      { name: "host", value: "db.prod.internal" },
      { name: "port", value: "5432" },
      { name: "username", value: "app_prod" },
      {
        name: "password",
        value: "locked",
        ciphertext: "enc:v1$3eW5qA7sD9$1fG3hJ5k$lZ7xC9vB1nM3qW5eR7tY",
        secret: true,
      },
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
  const [env, setEnv] = useState<EnvName>("development");
  const [file, setFile] = useState<FileId>("env");
  const [unlockedDemo, setUnlockedDemo] = useState(false);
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
    const text =
      row.secret && (!unlockedDemo || env === "production")
        ? row.name
        : `${row.name}=${row.value}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard unavailable in restricted browser context */
    }
    setCopiedKey(row.name);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="bezel-frame rounded-2xl border border-line-strong/60 p-2 sm:p-2.5">
      <SpotlightCard className="rounded-xl border border-line bg-surface text-left">
        {/* Repository header */}
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <span className="font-mono text-sm font-medium text-ink">
            acme<span className="text-ink-3">/</span>backend
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-2">
            <Lock size={10} strokeWidth={2.5} />
            Private
          </span>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUnlockedDemo((v) => !v)}
              aria-pressed={unlockedDemo}
              className={`press inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                unlockedDemo
                  ? "border-pine/40 bg-pine-soft text-pine-strong"
                  : "border-line bg-canvas text-ink-2 hover:border-ink hover:text-ink"
              }`}
            >
              <KeyRound size={11} />
              {unlockedDemo ? "Demo key active" : "Decrypt locally (demo)"}
            </button>
            <span className="hidden items-center gap-1.5 font-mono text-xs text-ink-3 md:inline-flex">
              <ShieldCheck size={13} className="text-pine" />
              encrypted on your device
            </span>
          </div>
        </div>

        {/* Branch tabs + environment switch */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-2 py-1 sm:px-3">
          <div
            className="flex max-w-full items-center gap-0.5 overflow-x-auto"
            role="tablist"
            aria-label="Branches"
          >
            {BRANCHES.map((b, i) => {
              const active = i === branchIdx;
              return (
                <button
                  key={b.name}
                  role="tab"
                  aria-selected={active}
                  onClick={() => pickBranch(i)}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 px-2.5 py-2 font-mono text-[0.8125rem] whitespace-nowrap transition-colors ${
                    active ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <GitBranch size={13} strokeWidth={2.25} className="text-ink-3" />
                  {b.name}
                  {b.protected && (
                    <Lock
                      size={11}
                      strokeWidth={2.5}
                      className="text-ink-3"
                      aria-label="Protected branch"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="repo-preview-branch-line"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute right-2 bottom-0 left-2 h-0.5 bg-ink"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div
            className="ml-auto flex items-center rounded-lg border border-line bg-canvas p-0.5"
            role="tablist"
            aria-label="Environments"
          >
            {ENVS.map((e) => {
              const available = branch.envs.includes(e);
              const active = e === env;
              return (
                <button
                  key={e}
                  role="tab"
                  aria-selected={active}
                  disabled={!available}
                  title={
                    available
                      ? `${e} environment`
                      : `Production is not available on ${branch.name}`
                  }
                  onClick={() => setEnv(e)}
                  className={`press inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    active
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
            className="flex gap-1 overflow-x-auto border-b border-line bg-canvas/60 px-3 py-3 sm:flex-col sm:border-r sm:border-b-0"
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
                  className={`press flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    active
                      ? "bg-surface text-ink ring-1 ring-line"
                      : "text-ink-2 hover:bg-surface-2 hover:text-ink"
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
              {unlockedDemo && env === "production"
                ? "Production keys are withheld on this demo device."
                : "Every file is versioned, encrypted, and reviewable."}
            </p>
          </aside>

          <AnimatePresence mode="wait">
            <motion.ul
              key={`${branch.name}-${env}-${file}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="divide-y divide-line"
              aria-label={`Values in ${file} for ${env}`}
            >
              {rows.map((row) => {
                const key = `${file}:${env}:${row.name}`;
                const isHidden = !row.secret && hiddenPublic[key];
                const copied = copiedKey === row.name;
                const canDecryptDemo =
                  unlockedDemo && row.secret && env !== "production";
                const lockedProd =
                  unlockedDemo && row.secret && env === "production";

                return (
                  <li
                    key={row.name}
                    className="group flex min-h-12 items-center gap-3 px-4 py-2 transition-colors hover:bg-surface-2/60"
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
                          canDecryptDemo ? (
                            <span className="text-pine-strong">
                              <DecryptedText
                                text={row.value}
                                trigger="mount"
                                durationMs={380}
                              />
                            </span>
                          ) : lockedProd ? (
                            <span className="inline-flex items-center gap-1 text-ink-3">
                              <Lock size={10} />
                              {row.ciphertext}
                            </span>
                          ) : (
                            <span className="masked">
                              {row.ciphertext ?? "••••••••••••••••"}
                            </span>
                          )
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
                        row.secret && !canDecryptDemo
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
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-canvas/50 px-4 py-2.5 text-[0.8125rem]">
          <GitCommitHorizontal size={14} className="shrink-0 text-pine" />
          <span className="min-w-0 flex-1 truncate font-medium text-ink">
            {branch.commit}
          </span>
          <span className="hidden shrink-0 truncate text-ink-3 xl:inline">
            {branch.author} · {branch.when}
          </span>
          <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-3">
            illustrative demo data
          </span>
        </div>
      </SpotlightCard>
    </div>
  );
}
