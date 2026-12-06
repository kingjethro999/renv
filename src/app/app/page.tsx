"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock, LockOpen, Plus } from "lucide-react";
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

export default function AppHomePage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [newName, setNewName] = useState("");
  const [orgs, setOrgs] = useState<OrgListItem[]>([]);
  const [newOrgName, setNewOrgName] = useState("");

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
        if (getVaultDek()) {
          await ensureIdentityPrivate(getVaultDek()!).catch(() => null);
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
    await ensureIdentityPrivate(dek).catch(() => null);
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
      setError("Vault passphrase must be at least 10 characters. It is the only key to your encrypted values — there is no recovery by the server.");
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
    if (!me?.vault.wrappedVaultKey) return;
    setBusy(true);
    try {
      const dek = await unlockVault(passphrase, me.vault.wrappedVaultKey);
      await finishUnlock(dek);
    } catch {
      setError("Incorrect passphrase. Your vault stays locked.");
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
        body: JSON.stringify({ name: newName.trim(), wrappedKey }),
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
    setStage("unlock");
  };

  const inputClass =
    "mt-1.5 h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink";
  const primaryClass =
    "press inline-flex h-11 items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";

  if (stage === "loading") {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-ink-2">
        <Loader2 size={16} className="animate-spin" /> Loading your vault…
      </div>
    );
  }

  if (stage === "setup" || stage === "unlock") {
    const isSetup = stage === "setup";
    return (
      <div className="mx-auto max-w-md pt-10">
        <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-surface-2 text-ink">
            {isSetup ? <Lock size={20} /> : <LockOpen size={20} />}
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-ink">
            {isSetup ? "Create your vault passphrase" : "Unlock your vault"}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            {isSetup
              ? "This passphrase derives the key that encrypts everything you store. It never leaves your device — if you lose it, your encrypted values are unrecoverable. There is no server-side reset, by design."
              : "Enter your vault passphrase to decrypt and unwrap your repository keys in this browser tab. It is never sent to the server."}
          </p>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}
          <form onSubmit={isSetup ? onSetup : onUnlock} className="mt-5 space-y-4">
            <div>
              <label htmlFor="vault-pass" className="block text-sm font-medium text-ink">
                Vault passphrase
              </label>
              <input
                id="vault-pass"
                type="password"
                required
                autoComplete={isSetup ? "new-password" : "current-password"}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="At least 10 characters"
                className={inputClass}
              />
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
            <button type="submit" disabled={busy} className={`${primaryClass} w-full`}>
              {busy && <Loader2 size={16} className="animate-spin" />}
              {isSetup ? "Create vault" : "Unlock vault"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title text-2xl font-semibold text-ink">Repositories</h1>
          <p className="mt-1 text-sm text-ink-2">
            Signed in as {me?.user.email ?? "you"}. Vault unlocked in this tab
            only.
          </p>
        </div>
        <button
          type="button"
          onClick={lockVault}
          className="press inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink-2 transition-colors hover:border-ink hover:text-ink"
        >
          <Lock size={14} /> Lock vault
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-md border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={onCreateRepo}
        className="mt-6 flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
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
        <button type="submit" disabled={busy || !newName.trim()} className={primaryClass}>
          <Plus size={16} /> Create repository
        </button>
      </form>

      <div className="mt-6 overflow-hidden rounded-lg border border-line bg-surface">
        {repos.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-2">
            No repositories yet. Create your first one above — its encryption
            key is generated here and wrapped to your vault.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {repos.map((repo) => (
              <li key={repo.id}>
                <Link
                  href={`/app/repos/${repo.id}`}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">
                      {me?.user.email?.split("@")[0] ?? "you"}
                      <span className="text-ink-3">/</span>
                      {repo.slug}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-ink-3">
                      {repo.name} · created{" "}
                      <span className="tnum">
                        {new Date(repo.created_at).toLocaleDateString()}
                      </span>
                    </span>
                  </span>
                  <span className="font-mono text-xs text-ink-3">encrypted</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <section aria-labelledby="orgs-heading" className="mt-12">
        <h2 id="orgs-heading" className="title text-xl font-semibold text-ink">
          Organizations
        </h2>
        <p className="mt-1 text-sm text-ink-2">
          Group repositories and teammates. Membership alone does not
          decrypt — repository keys are shared to each member&rsquo;s
          identity from the repository page.
        </p>

        <form
          onSubmit={onCreateOrg}
          className="mt-4 flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-end"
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

        <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
          {orgs.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-2">
              No organizations yet. Create one to group repositories and
              invite teammates.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {orgs.map((org) => (
                <li key={org.id}>
                  <Link
                    href={`/app/orgs/${org.id}`}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">
                        {org.name}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-xs text-ink-3">
                        {org.slug} · role {org.role}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-ink-3">open</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
