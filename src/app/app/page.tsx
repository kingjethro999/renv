"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BookLock,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { CopyCommand } from "@/components/CopyCommand";
import type { AuditEvent } from "@/components/app/repo/types";
import {
  generateDek,
  getVaultDek,
  setVaultDek,
  setupVault,
  unlockVault,
  wrapRepoKey,
  clearVaultDek,
} from "@/lib/vault";
import { ensureIdentityPrivate } from "@/lib/identity";
import { timeAgo } from "@/lib/time";
import { useLiveSync } from "@/lib/use-live-sync";

interface Me {
  user: { id: string; email: string | null; displayName: string | null };
  vault: { setup: boolean; salt: string | null; wrappedVaultKey: string | null };
}

interface Repo {
  id: string;
  name: string;
  slug: string;
  wrapped_key: string;
  org_id: string | null;
  access?: "owner" | "share" | "org";
  created_at: string;
}

interface OrgListItem {
  id: string;
  name: string;
  slug: string;
  role: string;
  created_at: string;
}

type Stage = "loading" | "setup" | "unlock" | "ready";
type RepoFilter = "all" | "owner" | "share" | "org";
type DialogKind = "repository" | "organization" | null;

function passphraseStrength(pass: string): { score: number; label: string } {
  if (!pass) return { score: 0, label: "Enter at least 10 characters" };
  let score = 0;
  if (pass.length >= 10) score += 1;
  if (pass.length >= 16) score += 1;
  if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
  if (/[0-9]/.test(pass) && /[^A-Za-z0-9]/.test(pass)) score += 1;
  const labels = [
    "Too short (min 10 chars)",
    "Minimum met",
    "Fair",
    "Strong",
    "Very strong",
  ];
  return { score, label: labels[score] ?? "Fair" };
}

export default function AppHomePage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [repos, setRepos] = useState<Repo[]>([]);
  const [search, setSearch] = useState("");
  const [repoFilter, setRepoFilter] = useState<RepoFilter>("all");
  const [showAllRepos, setShowAllRepos] = useState(false);

  const [orgs, setOrgs] = useState<OrgListItem[]>([]);
  const [activity, setActivity] = useState<AuditEvent[]>([]);
  const [identityReady, setIdentityReady] = useState(false);

  const [dialog, setDialog] = useState<DialogKind>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newOrgId, setNewOrgId] = useState("");
  const [newOrgName, setNewOrgName] = useState("");
  const pendingDialog = useRef<DialogKind>(null);

  const loadRepos = useCallback(async () => {
    const res = await fetch("/api/repos");
    if (!res.ok) throw new Error("Could not load repositories.");
    const data = (await res.json()) as { repositories: Repo[] };
    setRepos(data.repositories);
  }, []);

  const loadOrgs = useCallback(async () => {
    const res = await fetch("/api/organizations");
    if (!res.ok) return;
    const data = (await res.json()) as { organizations: OrgListItem[] };
    setOrgs(data.organizations);
  }, []);

  const loadActivity = useCallback(async () => {
    try {
      const res = await fetch("/api/audit");
      if (!res.ok) return;
      const data = (await res.json()) as { events: AuditEvent[] };
      setActivity(data.events.slice(0, 8));
    } catch {
      /* non-fatal */
    }
  }, []);

  const finishUnlock = useCallback(
    async (dek: CryptoKey) => {
      setVaultDek(dek);
      const idKey = await ensureIdentityPrivate(dek).catch(() => null);
      setIdentityReady(Boolean(idKey));
      await Promise.all([loadRepos(), loadOrgs(), loadActivity()]);
      setStage("ready");
    },
    [loadRepos, loadOrgs, loadActivity]
  );

  const syncDashboard = useCallback(() => {
    void loadRepos();
    void loadOrgs();
    void loadActivity();
  }, [loadRepos, loadOrgs, loadActivity]);

  useLiveSync({
    enabled: stage === "ready",
    onSync: syncDashboard,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) throw new Error("Could not load your session.");
        const data = (await res.json()) as Me;
        if (cancelled) return;
        setMe(data);
        const dek = getVaultDek();
        if (dek) {
          await finishUnlock(dek);
        } else {
          setStage(data.vault.setup ? "unlock" : "setup");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
          setStage("unlock");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [finishUnlock, router]);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("new");
    if (param === "repository" || param === "organization") {
      pendingDialog.current = param;
      router.replace("/app");
    }

    const onCustomNew = (e: Event) => {
      const detail = (e as CustomEvent<DialogKind>).detail;
      if (detail !== "repository" && detail !== "organization") return;
      if (stage === "ready") {
        setDialogError(null);
        setDialog(detail);
      } else {
        pendingDialog.current = detail;
      }
    };
    window.addEventListener("renv:new", onCustomNew);
    return () => window.removeEventListener("renv:new", onCustomNew);
  }, [router, stage]);

  useEffect(() => {
    if (stage === "ready" && pendingDialog.current) {
      setDialogError(null);
      setDialog(pendingDialog.current);
      pendingDialog.current = null;
    }
  }, [stage]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDialog(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  const onCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setDialogError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newOrgName.trim() }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok)
        throw new Error(data?.error ?? "Could not create organization.");
      setNewOrgName("");
      setDialog(null);
      await Promise.all([loadOrgs(), loadActivity()]);
    } catch (err) {
      setDialogError(
        err instanceof Error ? err.message : "Could not create organization."
      );
    } finally {
      setBusy(false);
    }
  };

  const onSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (passphrase.length < 10) {
      setError(
        "Vault passphrase must be at least 10 characters. It is the only key to your encrypted values, and the server cannot reset it."
      );
      return;
    }
    if (passphrase !== confirm) {
      setError("Passphrases do not match.");
      return;
    }
    setBusy(true);
    try {
      const { salt, wrappedVaultKey, dek } = await setupVault(passphrase);
      const res = await fetch("/api/vault/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salt, wrappedVaultKey }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Could not save your vault.");
      }
      setMe((prev) =>
        prev
          ? {
              ...prev,
              vault: { setup: true, salt, wrappedVaultKey },
            }
          : prev
      );
      setPassphrase("");
      setConfirm("");
      setShowPassphrase(false);
      await finishUnlock(dek);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not set up your vault."
      );
    } finally {
      setBusy(false);
    }
  };

  const onUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      let wrapped = me?.vault.wrappedVaultKey ?? null;
      if (!wrapped) {
        const res = await fetch("/api/auth/me");
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as Me;
          setMe(data);
          wrapped = data.vault.wrappedVaultKey;
        }
      }
      if (!wrapped) {
        setError(
          "Vault key metadata could not be loaded. Refresh the page and try again."
        );
        return;
      }

      let dek: CryptoKey;
      try {
        dek = await unlockVault(passphrase, wrapped);
      } catch {
        setError("Incorrect passphrase. Your vault stays locked.");
        return;
      }

      setPassphrase("");
      setShowPassphrase(false);
      await finishUnlock(dek);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your workspace."
      );
    } finally {
      setBusy(false);
    }
  };

  const onCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    const vaultDek = getVaultDek();
    if (!vaultDek || !newName.trim()) return;
    setDialogError(null);
    setBusy(true);
    try {
      const repoDek = await generateDek();
      const wrappedKey = await wrapRepoKey(repoDek, vaultDek);
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          wrappedKey,
          ...(newOrgId ? { orgId: newOrgId } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        repository?: Repo;
      } | null;
      if (!res.ok || !data?.repository) {
        throw new Error(data?.error ?? "Could not create repository.");
      }
      setRepos((prev) => [data.repository!, ...prev]);
      setNewName("");
      setNewOrgId("");
      setDialog(null);
      router.push(`/app/repos/${data.repository.id}`);
    } catch (err) {
      setDialogError(
        err instanceof Error ? err.message : "Could not create repository."
      );
    } finally {
      setBusy(false);
    }
  };

  const lockVault = () => {
    clearVaultDek();
    setPassphrase("");
    setShowPassphrase(false);
    setIdentityReady(false);
    setStage("unlock");
  };

  const orgMap = useMemo(
    () => new Map(orgs.map((o) => [o.id, o])),
    [orgs]
  );

  const sidebarRepos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
    );
  }, [repos, search]);

  const feedRepos = useMemo(() => {
    return sidebarRepos.filter((r) => {
      if (repoFilter === "all") return true;
      return (r.access ?? "owner") === repoFilter;
    });
  }, [sidebarRepos, repoFilter]);

  const handle =
    me?.user.email?.split("@")[0] ??
    me?.user.displayName?.toLowerCase().replace(/\s+/g, "-") ??
    "you";
  const initial = (me?.user.displayName || me?.user.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  if (stage === "loading") {
    return (
      <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
        <div className="w-full shrink-0 border-b border-line bg-surface px-4 py-6 lg:w-[320px] lg:border-r lg:border-b-0 lg:px-6">
          <div className="h-5 w-28 animate-pulse rounded bg-surface-2" />
          <div className="mt-6 h-8 animate-pulse rounded-md bg-surface-2" />
          <div className="mt-4 space-y-2">
            <div className="h-7 animate-pulse rounded-md bg-surface-2" />
            <div className="h-7 animate-pulse rounded-md bg-surface-2" />
            <div className="h-7 animate-pulse rounded-md bg-surface-2" />
          </div>
        </div>
        <div className="min-w-0 flex-1 px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-[880px] space-y-4">
            <div className="h-7 w-24 animate-pulse rounded bg-surface-2" />
            <div className="h-12 animate-pulse rounded-md bg-surface" />
            <div className="h-56 animate-pulse rounded-md border border-line bg-surface" />
          </div>
        </div>
      </div>
    );
  }

  if (stage === "setup" || stage === "unlock") {
    const isSetup = stage === "setup";
    const strength = passphraseStrength(passphrase);
    return (
      <div className="mx-auto w-full max-w-[400px] px-4 pt-16 pb-16">
        <div className="flex justify-center">
          <LogoMark size={44} />
        </div>
        <h1 className="mt-6 text-center text-2xl font-light tracking-[-0.01em] text-ink">
          {isSetup ? "Create your vault passphrase" : "Unlock your vault"}
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-ink-2">
          {isSetup
            ? "Derives your local wrapping key. Renv never sees it and cannot reset it."
            : "Unwrap your repository keys inside this tab."}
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
          onSubmit={isSetup ? onSetup : onUnlock}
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
                autoComplete={isSetup ? "new-password" : "current-password"}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="At least 10 characters"
                className="h-9 w-full rounded-md border border-line bg-canvas pr-9 pl-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none"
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
            {isSetup && (
              <div className="mt-2">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1 rounded-full transition-colors ${
                        strength.score >= step ? "bg-pine" : "bg-line"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 font-mono text-[11px] text-ink-3">
                  {strength.label}
                </p>
              </div>
            )}
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="vault-confirm"
                className="block text-sm font-medium text-ink"
              >
                Confirm passphrase
              </label>
              <input
                id="vault-confirm"
                type="password"
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat it exactly"
                className="mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="press flex h-9 w-full items-center justify-center gap-2 rounded-md bg-pine text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {isSetup ? "Create vault" : "Unlock vault"}
          </button>
        </form>

        <div className="mt-4 rounded-md border border-line p-4 text-center text-sm text-ink-2">
          Signed in as{" "}
          <span className="font-semibold text-ink">
            {me?.user.email ?? handle}
          </span>
          . Passphrases never leave this device.
        </div>
      </div>
    );
  }

  const visibleSidebarRepos = showAllRepos
    ? sidebarRepos
    : sidebarRepos.slice(0, 8);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
        {/* Left sidebar: Top repositories + Organizations */}
        <aside className="w-full shrink-0 border-b border-line bg-surface px-4 py-6 lg:sticky lg:top-[6.75rem] lg:h-[calc(100vh-6.75rem)] lg:w-[320px] lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[11px] font-semibold text-white">
              {initial}
            </span>
            <span className="truncate text-sm font-semibold text-ink">
              {handle}
            </span>
          </div>

          <div className="mt-6 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">
              Top repositories
            </h2>
            <button
              type="button"
              onClick={() => {
                setDialogError(null);
                setDialog("repository");
              }}
              className="press inline-flex h-7 items-center gap-1.5 rounded-md bg-pine px-2.5 text-xs font-medium text-white transition-colors hover:bg-pine-strong"
            >
              <BookLock size={14} />
              New
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a repository..."
            aria-label="Find a repository"
            className="mt-3 h-8 w-full rounded-md border border-line bg-canvas px-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none"
          />

          {sidebarRepos.length === 0 ? (
            <div className="mt-3 text-sm text-ink-3">
              {repos.length === 0 ? (
                <p>
                  No repositories yet.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setDialogError(null);
                      setDialog("repository");
                    }}
                    className="font-medium text-pine hover:underline"
                  >
                    Create your first repository
                  </button>
                </p>
              ) : (
                <p>No repositories match &ldquo;{search}&rdquo;.</p>
              )}
            </div>
          ) : (
            <>
              <ul className="mt-3 space-y-1">
                {visibleSidebarRepos.map((repo) => {
                  const org = repo.org_id ? orgMap.get(repo.org_id) : null;
                  const ownerLabel = org ? org.slug : handle;
                  return (
                    <li key={repo.id}>
                      <Link
                        href={`/app/repos/${repo.id}`}
                        className="flex items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors hover:bg-surface-2"
                      >
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink-3">
                          <Lock size={11} />
                        </span>
                        <span className="truncate text-sm font-semibold text-ink">
                          {ownerLabel}/{repo.slug}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {sidebarRepos.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllRepos((v) => !v)}
                  className="mt-2 px-1.5 text-xs font-medium text-ink-3 transition-colors hover:text-ink"
                >
                  {showAllRepos
                    ? "Show fewer"
                    : `Show more (${sidebarRepos.length - 8})`}
                </button>
              )}
            </>
          )}

          <div className="mt-8 border-t border-line pt-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">
                Your organizations
              </h2>
              <button
                type="button"
                onClick={() => {
                  setDialogError(null);
                  setDialog("organization");
                }}
                className="press inline-flex h-7 items-center rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
              >
                New
              </button>
            </div>

            {orgs.length === 0 ? (
              <p className="mt-3 text-xs text-ink-3">
                No organizations yet. Group repositories and invite teammates.
              </p>
            ) : (
              <ul className="mt-3 space-y-1">
                {orgs.map((org) => (
                  <li key={org.id}>
                    <Link
                      href={`/app/orgs/${org.id}`}
                      className="flex items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors hover:bg-surface-2"
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink-3">
                        <Building2 size={11} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                        {org.name}
                      </span>
                      <span className="font-mono text-[11px] text-ink-3">
                        {org.role}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* Center column: Home feed */}
        <div className="min-w-0 flex-1 px-4 py-6 lg:px-8">
          <div className="mx-auto w-full max-w-[880px]">
            <h1 className="text-xl font-semibold text-ink">Home</h1>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-md border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-pine/25 bg-pine-soft px-4 py-3 text-sm text-pine-strong">
              <ShieldCheck size={16} className="shrink-0 text-pine" />
              <span className="min-w-0 flex-1">
                Vault unlocked in this tab. Keys stay in memory and clear when
                you lock or close it.
              </span>
              <button
                type="button"
                onClick={lockVault}
                className="press ml-auto inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-2"
              >
                <Lock size={12} />
                Lock vault
              </button>
            </div>

            {/* Repositories feed card */}
            <div className="mt-6 overflow-hidden rounded-md border border-line bg-surface">
              <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink">
                    Repositories
                  </h2>
                  <span className="tnum rounded-full bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-2">
                    {feedRepos.length}
                  </span>
                </div>

                <div
                  className="ml-auto inline-flex overflow-hidden rounded-md border border-line"
                  role="group"
                  aria-label="Filter repositories by access"
                >
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "owner", label: "Owned" },
                      { id: "share", label: "Shared" },
                      { id: "org", label: "Organization" },
                    ] as const
                  ).map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRepoFilter(f.id)}
                      className={`h-7 px-3 text-xs transition-colors ${
                        idx > 0 ? "border-l border-line" : ""
                      } ${
                        repoFilter === f.id
                          ? "bg-surface-2 font-semibold text-ink"
                          : "bg-surface text-ink-2 hover:bg-surface-2/60 hover:text-ink"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {repos.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <BookLock size={28} className="mx-auto text-ink-3" />
                  <h3 className="mt-3 text-base font-semibold text-ink">
                    Create your first encrypted repository
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-[44ch] text-sm text-ink-2">
                    Keys generate locally in your browser and wrap directly to
                    your vault. Only ciphertext ever reaches the server.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDialogError(null);
                      setDialog("repository");
                    }}
                    className="press mt-5 inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3.5 text-sm font-medium text-white transition-colors hover:bg-pine-strong"
                  >
                    New repository
                  </button>
                </div>
              ) : feedRepos.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-ink-2">
                  No repositories match this filter.
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {feedRepos.map((repo) => {
                    const org = repo.org_id ? orgMap.get(repo.org_id) : null;
                    const ownerLabel = org ? org.slug : handle;
                    const access = repo.access ?? "owner";
                    return (
                      <div
                        key={repo.id}
                        className="flex items-start justify-between gap-4 px-4 py-5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/app/repos/${repo.id}`}
                              className="truncate text-base font-semibold text-pine hover:underline"
                            >
                              {ownerLabel}/{repo.slug}
                            </Link>
                            <span className="rounded-full border border-line px-2 py-px text-xs font-medium text-ink-2">
                              Private
                            </span>
                          </div>

                          {repo.name !== repo.slug && (
                            <p className="mt-1 truncate text-sm text-ink-2">
                              {repo.name}
                            </p>
                          )}

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
                            <span className="inline-flex items-center gap-1">
                              {access === "share" ? (
                                <>
                                  <Share2 size={12} /> Shared with you
                                </>
                              ) : access === "org" ? (
                                <>
                                  <Building2 size={12} />{" "}
                                  {org?.slug ?? "Organization"}
                                </>
                              ) : (
                                <>
                                  <KeyRound size={12} /> Owner
                                </>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Lock size={12} /> AES-256-GCM
                            </span>
                            <span className="tnum">
                              Created {timeAgo(repo.created_at)}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={`/app/repos/${repo.id}`}
                          className="press inline-flex h-7 shrink-0 items-center rounded-md border border-line bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-2"
                        >
                          Open
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent activity timeline */}
            <section aria-labelledby="activity-heading" className="mt-8">
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="activity-heading"
                  className="text-base font-semibold text-ink"
                >
                  Recent activity
                </h2>
                <Link
                  href="/app/audit"
                  className="text-sm font-medium text-pine hover:underline"
                >
                  View audit log
                </Link>
              </div>

              {activity.length === 0 ? (
                <div className="mt-4 rounded-md border border-line bg-surface px-4 py-8 text-center text-sm text-ink-2">
                  No activity yet. Changes, shares, and rollbacks show up here.
                </div>
              ) : (
                <ol className="mt-4 ml-3 space-y-4 border-l border-line pl-6">
                  {activity.map((ev) => {
                    const actor =
                      ev.actor_email?.split("@")[0] ??
                      ev.user_id ??
                      "someone";
                    const isDanger =
                      ev.action.includes("deny") ||
                      ev.action.includes("delete");
                    return (
                      <li key={ev.id} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute top-0.5 -left-[35px] inline-flex h-5 w-5 items-center justify-center rounded-full border border-line bg-surface"
                        >
                          <Activity
                            size={11}
                            className={isDanger ? "text-danger" : "text-pine"}
                          />
                        </span>
                        <p className="text-sm leading-snug text-ink-2">
                          <span className="font-semibold text-ink">
                            {actor}
                          </span>{" "}
                          {ev.action.replace(/[._]/g, " ")}
                          {ev.target_name && (
                            <>
                              {" "}
                              <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-xs text-ink">
                                {ev.target_name}
                              </code>
                            </>
                          )}
                          {ev.repo_id && ev.repo_slug && (
                            <>
                              {" "}
                              in{" "}
                              <Link
                                href={`/app/repos/${ev.repo_id}`}
                                className="font-semibold text-ink hover:text-pine hover:underline"
                              >
                                {ev.repo_slug}
                              </Link>
                            </>
                          )}
                          {ev.branch && (
                            <span className="ml-1 font-mono text-xs text-ink-3">
                              ({ev.branch}
                              {ev.environment ? `/${ev.environment}` : ""})
                            </span>
                          )}
                        </p>
                        <p className="tnum mt-0.5 text-xs text-ink-3">
                          {timeAgo(ev.created_at)}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        </div>

        {/* Right info column */}
        <aside className="hidden w-[320px] shrink-0 space-y-4 px-6 py-6 xl:block">
          <div className="rounded-md border border-line bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Vault</h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-2">Status</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-pine">
                  <span className="h-2 w-2 rounded-full bg-pine" />
                  Unlocked
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-2">Identity key</dt>
                <dd className="font-mono text-xs text-ink">
                  {identityReady ? "ECDH P-256" : "Initializing"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-2">Repositories</dt>
                <dd className="tnum font-mono text-xs text-ink">
                  {repos.length}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-2">Organizations</dt>
                <dd className="tnum font-mono text-xs text-ink">
                  {orgs.length}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-md border border-line bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Install the CLI</h2>
            <p className="mt-1.5 text-sm text-ink-2">
              Pull secrets or inject them straight into child process RAM.
            </p>
            <CopyCommand
              command="curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh"
              className="mt-3"
            />
            <div className="mt-3 flex items-center justify-between text-sm">
              <Link href="/cli" className="text-pine hover:underline">
                CLI reference
              </Link>
              <Link href="/app/cli-auth" className="text-pine hover:underline">
                Authorize a device
              </Link>
            </div>
          </div>

          <div className="rounded-md border border-line bg-surface p-4">
            <h2 className="text-sm font-semibold text-ink">Zero-knowledge</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
              Renv stores ciphertext and wrapped keys only. Organization
              membership never decrypts values on its own.
            </p>
          </div>
        </aside>
      </div>

      {/* Create repository / organization dialog */}
      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 p-4 pt-[10vh] backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDialog(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-dialog-title"
            className="w-full max-w-[560px] overflow-hidden rounded-xl border border-line bg-surface shadow-pop"
          >
            {dialog === "repository" ? (
              <form onSubmit={onCreateRepo}>
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                  <div>
                    <h2
                      id="create-dialog-title"
                      className="text-base font-semibold text-ink"
                    >
                      Create a new repository
                    </h2>
                    <p className="mt-0.5 text-sm text-ink-2">
                      A repository holds encrypted configuration across branches
                      and environments.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    aria-label="Close dialog"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-5 px-5 py-5">
                  {dialogError && (
                    <p
                      role="alert"
                      className="rounded-md border border-danger/30 bg-danger-bg px-3 py-2 text-sm text-danger"
                    >
                      {dialogError}
                    </p>
                  )}

                  <div>
                    <div className="grid grid-cols-[minmax(0,180px)_auto_minmax(0,1fr)] items-end gap-2">
                      <div>
                        <label
                          htmlFor="dialog-repo-owner"
                          className="block text-sm font-medium text-ink"
                        >
                          Owner
                        </label>
                        <select
                          id="dialog-repo-owner"
                          value={newOrgId}
                          onChange={(e) => setNewOrgId(e.target.value)}
                          className="mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-2.5 text-sm text-ink focus:border-ink focus:bg-surface focus:outline-none"
                        >
                          <option value="">{handle}</option>
                          {orgs.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <span className="pb-1.5 font-mono text-base text-ink-3">
                        /
                      </span>

                      <div>
                        <label
                          htmlFor="dialog-repo-name"
                          className="block text-sm font-medium text-ink"
                        >
                          Repository name
                        </label>
                        <input
                          id="dialog-repo-name"
                          autoFocus
                          required
                          maxLength={80}
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="backend"
                          className="mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none"
                        />
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-3">
                      Short and memorable names work best.
                    </p>
                  </div>

                  <fieldset>
                    <legend className="text-sm font-medium text-ink">
                      Visibility
                    </legend>
                    <div className="mt-2 flex items-start gap-3 rounded-md border border-pine/40 bg-pine-soft/50 p-3">
                      <input
                        type="radio"
                        checked
                        disabled
                        readOnly
                        aria-label="Private repository"
                        className="mt-1 accent-pine"
                      />
                      <Lock size={16} className="mt-0.5 shrink-0 text-pine" />
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          Private
                        </p>
                        <p className="mt-0.5 text-xs text-ink-2">
                          Only people you share keys with can decrypt values.
                          Renv repositories are always private.
                        </p>
                      </div>
                    </div>
                  </fieldset>
                </div>

                <div className="flex justify-end gap-2 border-t border-line bg-canvas px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    className="press h-8 rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-surface-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy || !newName.trim()}
                    className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3 text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" />}
                    Create repository
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={onCreateOrg}>
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                  <div>
                    <h2
                      id="create-dialog-title"
                      className="text-base font-semibold text-ink"
                    >
                      Create a new organization
                    </h2>
                    <p className="mt-0.5 text-sm text-ink-2">
                      Group repositories and teammates under one namespace.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    aria-label="Close dialog"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-4 px-5 py-5">
                  {dialogError && (
                    <p
                      role="alert"
                      className="rounded-md border border-danger/30 bg-danger-bg px-3 py-2 text-sm text-danger"
                    >
                      {dialogError}
                    </p>
                  )}

                  <div>
                    <label
                      htmlFor="dialog-org-name"
                      className="block text-sm font-medium text-ink"
                    >
                      Organization name
                    </label>
                    <input
                      id="dialog-org-name"
                      autoFocus
                      required
                      maxLength={80}
                      value={newOrgName}
                      onChange={(e) => setNewOrgName(e.target.value)}
                      placeholder="Acme Inc"
                      className="mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none"
                    />
                    <p className="mt-1.5 text-xs text-ink-3">
                      Membership groups repositories and people. Keys are still
                      shared per repository.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-line bg-canvas px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setDialog(null)}
                    className="press h-8 rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-surface-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy || !newOrgName.trim()}
                    className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3 text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" />}
                    Create organization
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
