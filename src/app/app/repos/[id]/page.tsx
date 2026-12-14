"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  Check,
  Eye,
  EyeOff,
  FileCode2,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Loader2,
  Lock,
  Settings,
  Shield,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import {
  getVaultDek,
  setVaultDek,
  unlockVault,
  unwrapForRecipient,
  unwrapRepoKey,
} from "@/lib/vault";
import { ensureIdentityPrivate } from "@/lib/identity";
import { useLiveSync } from "@/lib/use-live-sync";
import { VariablesPanel } from "@/components/app/repo/VariablesPanel";
import { BranchesPanel } from "@/components/app/repo/BranchesPanel";
import { CommitsPanel } from "@/components/app/repo/CommitsPanel";
import { PullRequestsPanel } from "@/components/app/repo/PullRequestsPanel";
import { AccessPanel } from "@/components/app/repo/AccessPanel";
import { AuditPanel } from "@/components/app/repo/AuditPanel";
import { SettingsPanel } from "@/components/app/repo/SettingsPanel";
import type {
  Access,
  AuditEvent,
  BranchView,
  CommitRow,
  EnvName,
  PolicyRow,
  PullRequestRow,
  Repo,
  ShareView,
  VariableRow,
} from "@/components/app/repo/types";

interface Me {
  user: { id: string; email: string | null; displayName: string | null };
  vault: {
    setup: boolean;
    salt: string | null;
    wrappedVaultKey: string | null;
    identity?: { publicKey: string | null; wrappedIdentityKey: string | null };
  };
}

type TabKey =
  | "variables"
  | "branches"
  | "commits"
  | "prs"
  | "access"
  | "audit"
  | "settings";

const TABS: { key: TabKey; label: string; icon: typeof FileCode2 }[] = [
  { key: "variables", label: "Variables", icon: FileCode2 },
  { key: "branches", label: "Branches", icon: GitBranch },
  { key: "commits", label: "Commits", icon: GitCommitHorizontal },
  { key: "prs", label: "Pull requests", icon: GitPullRequest },
  { key: "access", label: "Access & IAM", icon: Shield },
  { key: "audit", label: "Audit log", icon: Activity },
  { key: "settings", label: "Settings", icon: Settings },
];

export default function RepoPage() {
  const params = useParams<{ id: string }>();
  const repoId = params.id;
  const router = useRouter();

  const [me, setMe] = useState<Me | null>(null);
  const [repo, setRepo] = useState<Repo | null>(null);
  const [orgSlug, setOrgSlug] = useState<string | null>(null);
  const [access, setAccess] = useState<Access | null>(null);
  const [repoDek, setRepoDek] = useState<CryptoKey | null>(null);
  const [identityReady, setIdentityReady] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [copiedClone, setCopiedClone] = useState(false);
  const cloneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<TabKey>("variables");
  const [branch, setBranch] = useState("main");
  const [env, setEnv] = useState<EnvName>("development");

  const [rows, setRows] = useState<VariableRow[]>([]);
  const [branches, setBranches] = useState<BranchView[]>([]);
  const [commits, setCommits] = useState<CommitRow[]>([]);
  const [pullRequests, setPullRequests] = useState<PullRequestRow[]>([]);
  const [shares, setShares] = useState<ShareView[]>([]);
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);

  const loadVariables = useCallback(async () => {
    const qs = new URLSearchParams({ branch, environment: env });
    const res = await fetch(`/api/repos/${repoId}/variables?${qs}`);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? "Could not load variables.");
    }
    const data = (await res.json()) as { variables: VariableRow[] };
    setRows(data.variables);
  }, [repoId, branch, env]);

  const loadBranches = useCallback(async () => {
    const res = await fetch(`/api/repos/${repoId}/branches`);
    if (!res.ok) return;
    const data = (await res.json()) as { branches: BranchView[] };
    setBranches(data.branches);
  }, [repoId]);

  const loadCommits = useCallback(async () => {
    const res = await fetch(`/api/repos/${repoId}/commits`);
    if (!res.ok) return;
    const data = (await res.json()) as { commits: CommitRow[] };
    setCommits(data.commits);
  }, [repoId]);

  const loadPullRequests = useCallback(async () => {
    const res = await fetch(`/api/repos/${repoId}/pull-requests`);
    if (!res.ok) return;
    const data = (await res.json()) as { pullRequests: PullRequestRow[] };
    setPullRequests(data.pullRequests);
  }, [repoId]);

  const loadShares = useCallback(async () => {
    const res = await fetch(`/api/repos/${repoId}/shares`);
    if (!res.ok) return;
    const data = (await res.json()) as { shares: ShareView[] };
    setShares(data.shares);
  }, [repoId]);

  const loadPolicies = useCallback(async () => {
    const res = await fetch(`/api/repos/${repoId}/policies`);
    if (!res.ok) return;
    const data = (await res.json()) as { policies: PolicyRow[] };
    setPolicies(data.policies);
  }, [repoId]);

  const loadAudit = useCallback(async () => {
    const res = await fetch(`/api/repos/${repoId}/audit`);
    if (!res.ok) return;
    const data = (await res.json()) as { events: AuditEvent[] };
    setAuditEvents(data.events);
  }, [repoId]);

  const reloadWorkspaceData = useCallback(async () => {
    await Promise.all([
      loadVariables().catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load variables.")
      ),
      loadBranches(),
      loadCommits(),
      loadPullRequests(),
      loadPolicies(),
      loadAudit(),
    ]);
  }, [
    loadVariables,
    loadBranches,
    loadCommits,
    loadPullRequests,
    loadPolicies,
    loadAudit,
  ]);

  const { live } = useLiveSync({
    repoId,
    enabled: Boolean(repoDek),
    onSync: reloadWorkspaceData,
  });

  const loadRepo = useCallback(
    async (vaultDek: CryptoKey) => {
      const identity = await ensureIdentityPrivate(vaultDek).catch(() => null);
      setIdentityReady(Boolean(identity));
      const res = await fetch(`/api/repos/${repoId}`);
      if (res.status === 404) {
        setError("Repository not found.");
        return;
      }
      if (!res.ok) throw new Error("Could not load repository.");
      const data = (await res.json()) as {
        repository: Repo;
        access: Access;
        shareWrappedKey: string | null;
        sharerId: string | null;
      };
      setRepo(data.repository);
      setAccess(data.access);
      let dek: CryptoKey | null = null;
      if (data.access === "owner") {
        dek = await unwrapRepoKey(data.repository.wrapped_key, vaultDek);
      } else if (
        data.access === "share" &&
        data.shareWrappedKey &&
        data.sharerId &&
        identity
      ) {
        const pkRes = await fetch(`/api/users/${data.sharerId}/public-key`);
        if (pkRes.ok) {
          const { publicKey } = (await pkRes.json()) as { publicKey: string };
          dek = await unwrapForRecipient(data.shareWrappedKey, identity, publicKey);
        }
      }
      setRepoDek(dek);
      if (data.access === "owner") void loadShares();
      void loadBranches();
      void loadCommits();
      void loadPullRequests();
      void loadPolicies();
      void loadAudit();
    },
    [
      repoId,
      loadShares,
      loadBranches,
      loadCommits,
      loadPullRequests,
      loadPolicies,
      loadAudit,
    ]
  );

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
        if (vaultDek) await loadRepo(vaultDek);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadRepo, router]);

  useEffect(() => {
    if (!repoDek) return;
    let cancelled = false;
    const qs = new URLSearchParams({ branch, environment: env });
    fetch(`/api/repos/${repoId}/variables?${qs}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? "Could not load variables.");
        }
        return (await res.json()) as { variables: VariableRow[] };
      })
      .then((data) => {
        if (!cancelled) setRows(data.variables);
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

  useEffect(() => {
    if (!repo?.org_id) return;
    const orgId = repo.org_id;
    let cancelled = false;
    fetch("/api/organizations")
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          organizations?: { id: string; slug: string }[];
        };
      })
      .then((data) => {
        if (cancelled) return;
        const found = data?.organizations?.find((o) => o.id === orgId);
        setOrgSlug(found?.slug ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [repo?.org_id]);

  useEffect(
    () => () => {
      if (cloneTimer.current) clearTimeout(cloneTimer.current);
    },
    []
  );

  const copyCloneCommand = async () => {
    if (!repo) return;
    const cmd = `renv clone ${repo.slug}`;
    try {
      await navigator.clipboard.writeText(cmd);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = cmd;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedClone(true);
    if (cloneTimer.current) clearTimeout(cloneTimer.current);
    cloneTimer.current = setTimeout(() => setCopiedClone(false), 1800);
  };

  const onUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      let wrapped = me?.vault.wrappedVaultKey ?? null;
      if (!wrapped) {
        const meRes = await fetch("/api/auth/me");
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        if (meRes.ok) {
          const meData = (await meRes.json()) as Me;
          setMe(meData);
          wrapped = meData.vault.wrappedVaultKey;
        }
      }
      if (!wrapped) {
        setError("Vault key metadata could not be loaded. Refresh the page and try again.");
        return;
      }

      let vaultDek: CryptoKey;
      try {
        vaultDek = await unlockVault(passphrase, wrapped);
      } catch {
        setError("Incorrect passphrase. Vault stays locked.");
        return;
      }

      setPassphrase("");
      setShowPassphrase(false);
      setVaultDek(vaultDek);
      await loadRepo(vaultDek);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unwrap repository key.");
    } finally {
      setBusy(false);
    }
  };

  if (me && !me.vault.setup) {
    return (
      <div className="mx-auto w-full max-w-[400px] px-4 pt-16 pb-16">
        <div className="flex justify-center">
          <LogoMark size={44} />
        </div>
        <h1 className="mt-6 text-center text-2xl font-light tracking-[-0.01em] text-ink">
          Create your vault first
        </h1>
        <div className="mt-5 rounded-md border border-line bg-surface p-5 text-center">
          <p className="text-sm text-ink-2">
            Create your vault passphrase first so this repository&rsquo;s
            encryption key can be unwrapped locally.
          </p>
          <Link
            href="/app"
            className="press mt-4 inline-flex h-9 w-full items-center justify-center rounded-md bg-pine text-sm font-medium text-white transition-colors hover:bg-pine-strong"
          >
            Set up vault
          </Link>
        </div>
      </div>
    );
  }

  if (!repoDek && access !== "org") {
    return (
      <div className="mx-auto w-full max-w-[400px] px-4 pt-16 pb-16">
        <div className="flex justify-center">
          <LogoMark size={44} />
        </div>
        <h1 className="mt-6 text-center text-2xl font-light tracking-[-0.01em] text-ink">
          Unlock your vault
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-ink-2">
          Enter your vault passphrase to unwrap this repository&rsquo;s key in
          this tab. It never reaches the server.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-md border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        )}
        <form
          onSubmit={onUnlock}
          className="mt-5 space-y-4 rounded-md border border-line bg-surface p-4"
        >
          <div>
            <label
              htmlFor="vault-pass"
              className="block text-sm font-medium text-ink"
            >
              Vault passphrase
            </label>
            <div className="relative mt-1.5">
              <input
                id="vault-pass"
                type={showPassphrase ? "text" : "password"}
                required
                autoFocus
                autoComplete="current-password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                className="h-9 w-full rounded-md border border-line bg-canvas pr-9 pl-3 text-sm text-ink focus:border-ink focus:bg-surface focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassphrase((v) => !v)}
                aria-label={
                  showPassphrase ? "Hide passphrase" : "Show passphrase"
                }
                className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-ink-3 transition-colors hover:text-ink"
              >
                {showPassphrase ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="press flex h-9 w-full items-center justify-center gap-2 rounded-md bg-pine text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            Unlock
          </button>
        </form>
        <div className="mt-4 rounded-md border border-line p-4 text-center text-sm text-ink-2">
          <Link href="/app" className="font-medium text-pine hover:underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const openPrCount = pullRequests.filter(
    (p) => p.status === "open" || p.status === "approved"
  ).length;
  const effectiveOrgSlug = repo?.org_id ? orgSlug : null;
  const ownerLabel =
    effectiveOrgSlug ??
    me?.user.email?.split("@")[0] ??
    me?.user.displayName ??
    "you";

  return (
    <div>
      {/* GitHub-style repository header + UnderlineTabs */}
      <div className="border-b border-line bg-surface">
        <div className="mx-auto w-full max-w-[1280px] px-4 pt-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-lg sm:text-xl">
              <Lock size={16} className="shrink-0 text-ink-3" />
              <div className="flex min-w-0 items-center gap-1">
                <Link
                  href="/app"
                  className="truncate text-pine hover:underline"
                >
                  {ownerLabel}
                </Link>
                <span className="text-ink-3">/</span>
                <span className="truncate font-semibold text-pine">
                  {repo?.slug ?? "repository"}
                </span>
              </div>
              <span className="rounded-full border border-line px-2 py-px text-xs font-medium text-ink-2">
                Private
              </span>
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              {live && (
                <span
                  title="Connected to live updates"
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-pine/25 bg-pine-soft px-2.5 font-mono text-xs font-medium text-pine"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-pine" />
                  Live
                </span>
              )}
              {access && (
                <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 font-mono text-xs font-medium text-ink-2">
                  <ShieldCheck size={12} className="text-pine" />
                  {access === "owner"
                    ? "Owner"
                    : access === "share"
                      ? "Shared with you"
                      : "Org member"}
                </span>
              )}
              {repo && (
                <button
                  type="button"
                  onClick={() => void copyCloneCommand()}
                  className="press inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 font-mono text-xs font-medium text-ink transition-colors hover:bg-surface-2"
                >
                  {copiedClone ? (
                    <>
                      <Check size={12} className="text-pine" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Terminal size={12} className="text-ink-3" />
                      Clone
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="mt-2 text-sm text-ink-2">
            {repo && repo.name !== repo.slug
              ? repo.name
              : "Encrypted on your device with AES-256-GCM. The server stores ciphertext only."}
          </p>

          {repo && repoDek && (
            <nav
              role="tablist"
              aria-label="Repository sections"
              className="-mb-px mt-4 flex gap-1 overflow-x-auto"
            >
              {TABS.map((t) => {
                if (t.key === "access" && access !== "owner") return null;
                const Icon = t.icon;
                const active = tab === t.key;
                const badgeCount =
                  t.key === "prs"
                    ? openPrCount
                    : t.key === "branches"
                      ? branches.length
                      : t.key === "commits"
                        ? commits.length
                        : 0;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setError(null);
                      setTab(t.key);
                    }}
                    className={`relative my-2 inline-flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors hover:bg-surface-2 ${
                      active
                        ? "font-semibold text-ink"
                        : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    <Icon
                      size={16}
                      className={active ? "text-ink" : "text-ink-3"}
                    />
                    {t.label}
                    {badgeCount > 0 && (
                      <span className="tnum rounded-full bg-surface-2 px-1.5 py-px font-mono text-xs text-ink">
                        {badgeCount}
                      </span>
                    )}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-1 -bottom-2 h-0.5 rounded-full bg-pine"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <p
            role="alert"
            className="rounded-md border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {access === "org" && !repoDek ? (
          <div className="rounded-md border border-line bg-surface p-6">
            <h2 className="font-medium text-ink">
              No key shared to your identity yet
            </h2>
            <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-2">
              You can see this repository as an organization member, but its
              encryption key has not been shared to your identity. Decryption
              is cryptographic, so ask the repository owner to wrap the key for
              you. Revoking access removes future wraps; values already
              downloaded cannot be un-copied.
            </p>
          </div>
        ) : (
          repo &&
          repoDek && (
            <>
              {tab === "variables" && (
                <VariablesPanel
                  repoId={repo.id}
                  repoSlug={repo.slug}
                  repoDek={repoDek}
                  branch={branch}
                  onBranchChange={setBranch}
                  branches={branches}
                  env={env}
                  onEnvChange={setEnv}
                  rows={rows}
                  onReload={reloadWorkspaceData}
                  onError={setError}
                />
              )}

              {tab === "branches" && (
                <BranchesPanel
                  repoId={repo.id}
                  repoDek={repoDek}
                  access={access}
                  branches={branches}
                  activeBranch={branch}
                  onSelectCell={(b, e) => {
                    setBranch(b);
                    setEnv(e);
                    setTab("variables");
                  }}
                  onReload={reloadWorkspaceData}
                  onError={setError}
                />
              )}

              {tab === "commits" && (
                <CommitsPanel
                  repoId={repo.id}
                  commits={commits}
                  onReload={reloadWorkspaceData}
                  onError={setError}
                />
              )}

              {tab === "prs" && (
                <PullRequestsPanel
                  repoId={repo.id}
                  repoDek={repoDek}
                  access={access}
                  branches={branches}
                  pullRequests={pullRequests}
                  onReload={reloadWorkspaceData}
                  onError={setError}
                />
              )}

              {tab === "access" && access === "owner" && (
                <AccessPanel
                  repo={repo}
                  repoDek={repoDek}
                  meId={me?.user.id}
                  identityReady={identityReady}
                  shares={shares}
                  policies={policies}
                  onReloadShares={loadShares}
                  onReloadPolicies={async () => {
                    await loadPolicies();
                    await loadAudit();
                  }}
                  onError={setError}
                />
              )}

              {tab === "audit" && <AuditPanel events={auditEvents} />}

              {tab === "settings" && (
                <SettingsPanel
                  repo={repo}
                  access={access}
                  branch={branch}
                  env={env}
                  onError={setError}
                />
              )}
            </>
          )
        )}
      </div>
    </div>
  );
}
