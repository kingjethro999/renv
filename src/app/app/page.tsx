"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Eye,
  EyeOff,
  FolderGit2,
  KeyRound,
  Loader2,
  Lock,
  LockOpen,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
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
import { SpotlightCard } from "@/components/fx/SpotlightCard";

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
  access?: string;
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
  const [newName, setNewName] = useState("");
  const [newOrgId, setNewOrgId] = useState("");
  const [orgs, setOrgs] = useState<OrgListItem[]>([]);
  const [newOrgName, setNewOrgName] = useState("");
  const [identityReady, setIdentityReady] = useState(false);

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
          const idKey = await ensureIdentityPrivate(dek).catch(() => null);
          if (!cancelled) setIdentityReady(Boolean(idKey));
          await loadRepos();
          await loadOrgs();
          if (!cancelled) setStage("ready");
        } else {
          setStage(data.vault.setup ? "unlock" : "setup");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
          setStage("unlock");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadRepos, loadOrgs, router]);

  const finishUnlock = async (dek: CryptoKey) => {
    setVaultDek(dek);
    const idKey = await ensureIdentityPrivate(dek).catch(() => null);
    setIdentityReady(Boolean(idKey));
    await loadRepos();
    await loadOrgs();
    setStage("ready");
  };

  const onCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setError(null);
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
      if (!res.ok) throw new Error(data?.error ?? "Could not create organization.");
      setNewOrgName("");
      await loadOrgs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create organization.");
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
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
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
      setError(err instanceof Error ? err.message : "Could not set up your vault.");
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
        setError("Vault key metadata could not be loaded. Refresh the page and try again.");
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
      setError(err instanceof Error ? err.message : "Could not load your workspace.");
    } finally {
      setBusy(false);
    }
  };

  const onCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    const vaultDek = getVaultDek();
    if (!vaultDek || !newName.trim()) return;
    setError(null);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create repository.");
    } finally {
      setBusy(false);
    }
  };

  const lockVault = () => {
    clearVaultDek();
    setPassphrase("");
    setIdentityReady(false);
    setStage("unlock");
  };

  const orgMap = useMemo(
    () => new Map(orgs.map((o) => [o.id, o])),
    [orgs]
  );

  const filteredRepos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
    );
  }, [repos, search]);

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";
  const primaryClass =
    "press inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";

  if (stage === "loading") {
    return (
      <div className="space-y-4 py-12">
        <div className="h-20 animate-pulse rounded-xl border border-line bg-surface" />
        <div className="h-44 animate-pulse rounded-xl border border-line bg-surface" />
      </div>
    );
  }

  if (stage === "setup" || stage === "unlock") {
    const isSetup = stage === "setup";
    const strength = passphraseStrength(passphrase);
    return (
      <div className="mx-auto max-w-md pt-10">
        <div className="bezel-frame rounded-2xl border border-line-strong/60 p-1.5">
          <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
              {isSetup ? <Lock size={20} /> : <LockOpen size={20} />}
            </span>
            <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-ink">
              {isSetup ? "Create your vault passphrase" : "Unlock your vault"}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              {isSetup
                ? "This passphrase derives the key that wraps everything you store. It never leaves your device, and there is no server-side reset if lost."
                : "Enter your vault passphrase to decrypt and unwrap your repository keys in this browser tab. It is never sent to the server."}
            </p>
            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )}
            <form onSubmit={isSetup ? onSetup : onUnlock} className="mt-5 space-y-4">
              <div>
                <label htmlFor="vault-pass" className="block text-sm font-medium text-ink">
                  Vault passphrase
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="vault-pass"
                    type={showPassphrase ? "text" : "password"}
                    required
                    autoComplete={isSetup ? "new-password" : "current-password"}
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="At least 10 characters"
                    className={`${inputClass} mt-0 pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassphrase((v) => !v)}
                    aria-label={showPassphrase ? "Hide passphrase" : "Show passphrase"}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-ink-3 transition-colors hover:text-ink"
                  >
                    {showPassphrase ? <EyeOff size={16} /> : <Eye size={16} />}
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
                  <label htmlFor="vault-confirm" className="block text-sm font-medium text-ink">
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
                    className={inputClass}
                  />
                </div>
              )}
              <button type="submit" disabled={busy} className={`${primaryClass} h-11 w-full`}>
                {busy && <Loader2 size={16} className="animate-spin" />}
                {isSetup ? "Create vault" : "Unlock vault"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Workspace header + telemetry bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title text-2xl font-semibold text-ink sm:text-3xl">
            Workspace
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Signed in as <span className="font-mono text-ink">{me?.user.email ?? "you"}</span>.
            Keys live in memory for this tab only.
          </p>
        </div>
        <button
          type="button"
          onClick={lockVault}
          className="press inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink-2 transition-colors hover:border-ink hover:text-ink"
        >
          <Lock size={14} /> Lock vault
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="font-mono text-[11px] text-ink-3 uppercase">Repositories</p>
          <p className="tnum mt-1 text-2xl font-semibold text-ink">{repos.length}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="font-mono text-[11px] text-ink-3 uppercase">Organizations</p>
          <p className="tnum mt-1 text-2xl font-semibold text-ink">{orgs.length}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="font-mono text-[11px] text-ink-3 uppercase">Vault status</p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm font-medium text-pine">
            <ShieldCheck size={15} /> Unlocked locally
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="font-mono text-[11px] text-ink-3 uppercase">Identity key</p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm font-medium text-ink">
            <KeyRound size={15} className={identityReady ? "text-pine" : "text-ink-3"} />
            {identityReady ? "ECDH P-256 active" : "Initializing"}
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {/* Repositories section */}
      <section aria-labelledby="repos-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="repos-heading" className="text-lg font-semibold text-ink">
            Repositories
          </h2>
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter repositories..."
              aria-label="Filter repositories"
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-8 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
            />
          </div>
        </div>

        <form
          onSubmit={onCreateRepo}
          className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[1fr_200px_auto] sm:items-end"
        >
          <div>
            <label htmlFor="repo-name" className="block text-sm font-medium text-ink">
              New repository
            </label>
            <input
              id="repo-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="backend"
              maxLength={80}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="repo-org" className="block text-sm font-medium text-ink">
              Owner scope
            </label>
            <select
              id="repo-org"
              value={newOrgId}
              onChange={(e) => setNewOrgId(e.target.value)}
              className={inputClass}
            >
              <option value="">Personal</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={busy || !newName.trim()} className={primaryClass}>
            <Plus size={16} /> Create repository
          </button>
        </form>

        {filteredRepos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-12 text-center text-sm text-ink-2">
            {repos.length === 0
              ? "No repositories yet. Create your first one above; its key is generated locally and wrapped to your vault."
              : "No repositories match your filter."}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRepos.map((repo) => {
              const org = repo.org_id ? orgMap.get(repo.org_id) : null;
              return (
                <Link key={repo.id} href={`/app/repos/${repo.id}`} className="block">
                  <SpotlightCard className="h-full p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
                        <FolderGit2 size={15} />
                      </span>
                      <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-2 uppercase">
                        {repo.access ?? "owner"}
                      </span>
                    </div>
                    <p className="mt-3.5 truncate font-mono text-sm font-semibold text-ink">
                      {org ? org.slug : me?.user.email?.split("@")[0] ?? "you"}
                      <span className="text-ink-3">/</span>
                      {repo.slug}
                    </p>
                    <p className="mt-1 truncate text-xs text-ink-3">
                      {repo.name} · created{" "}
                      <span className="tnum">
                        {new Date(repo.created_at).toLocaleDateString()}
                      </span>
                    </p>
                    <p className="mt-4 flex items-center gap-1.5 font-mono text-[11px] text-pine">
                      <ShieldCheck size={12} />
                      AES-256-GCM wrapped
                    </p>
                  </SpotlightCard>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Organizations section */}
      <section aria-labelledby="orgs-heading" className="space-y-4 border-t border-line pt-8">
        <div>
          <h2 id="orgs-heading" className="text-lg font-semibold text-ink">
            Organizations
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Group repositories and teammates. Membership alone does not decrypt
            values; keys are shared per repository to each member&rsquo;s identity.
          </p>
        </div>

        <form
          onSubmit={onCreateOrg}
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label htmlFor="org-name" className="block text-sm font-medium text-ink">
              New organization
            </label>
            <input
              id="org-name"
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="Acme Inc"
              maxLength={80}
              className={inputClass}
            />
          </div>
          <button type="submit" disabled={busy || !newOrgName.trim()} className={primaryClass}>
            <Plus size={16} /> Create organization
          </button>
        </form>

        {orgs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center text-sm text-ink-2">
            No organizations yet. Create one to group repositories and invite
            teammates.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {orgs.map((org) => (
              <Link key={org.id} href={`/app/orgs/${org.id}`} className="block">
                <SpotlightCard className="h-full p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
                      <Building2 size={15} />
                    </span>
                    <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-2 uppercase">
                      {org.role}
                    </span>
                  </div>
                  <p className="mt-3.5 truncate text-sm font-semibold text-ink">
                    {org.name}
                  </p>
                  <p className="mt-1 truncate font-mono text-xs text-ink-3">
                    {org.slug}
                  </p>
                </SpotlightCard>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
