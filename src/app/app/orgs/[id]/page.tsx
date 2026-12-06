"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { generateDek, getVaultDek, wrapRepoKey } from "@/lib/vault";

interface Org {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  created_at: string;
}

interface Member {
  user_id: string;
  email: string | null;
  display_name: string | null;
  role: string;
  joined_at: string;
  has_identity: boolean;
}

interface Repo {
  id: string;
  name: string;
  slug: string;
  org_id: string | null;
  access: string;
  created_at: string;
}

export default function OrgPage() {
  const params = useParams<{ id: string }>();
  const orgId = params.id;
  const router = useRouter();

  const [org, setOrg] = useState<Org | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [vaultReady, setVaultReady] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [armedRemove, setArmedRemove] = useState<string | null>(null);
  const [newRepoName, setNewRepoName] = useState("");

  const loadOrg = useCallback(async () => {
    const res = await fetch(`/api/organizations/${orgId}`);
    if (res.status === 404) {
      setError("Organization not found.");
      return;
    }
    if (!res.ok) throw new Error("Could not load organization.");
    const data = (await res.json()) as {
      organization: Org;
      role: string;
      members: Member[];
    };
    setOrg(data.organization);
    setRole(data.role);
    setMembers(data.members);
  }, [orgId]);

  const loadRepos = useCallback(async () => {
    const res = await fetch("/api/repos");
    if (!res.ok) return;
    const data = (await res.json()) as { repositories: Repo[] };
    setRepos(data.repositories.filter((r) => r.org_id === orgId));
  }, [orgId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meRes = await fetch("/api/auth/me");
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        if (cancelled) return;
        setVaultReady(Boolean(getVaultDek()));
        await loadOrg();
        await loadRepos();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadOrg, loadRepos, router]);

  const onInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/organizations/${orgId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not add member.");
      setInviteEmail("");
      setNotice("Member added. Share repository keys from each repository page so they can decrypt.");
      await loadOrg();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add member.");
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async (userId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/organizations/${orgId}/members/${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not remove member.");
      }
      await loadOrg();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove member.");
    } finally {
      setBusy(false);
      setArmedRemove(null);
    }
  };

  const onCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    const vaultDek = getVaultDek();
    if (!vaultDek || !newRepoName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const repoDek = await generateDek();
      const wrappedKey = await wrapRepoKey(repoDek, vaultDek);
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newRepoName.trim(), wrappedKey, orgId }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not create repository.");
      setNewRepoName("");
      setNotice(
        "Repository created. Open it and use Share → “Share to all organization members” so teammates can decrypt."
      );
      await loadRepos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create repository.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink";
  const primaryClass =
    "press inline-flex h-10 items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";
  const canManage = role === "owner" || role === "admin";

  if (!org && !error) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-ink-2">
        <Loader2 size={16} className="animate-spin" /> Loading organization…
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/app"
        className="text-sm font-medium text-ink-3 underline decoration-line-strong underline-offset-4 hover:text-ink"
      >
        ← Repositories
      </Link>
      <h1 className="title mt-2 text-2xl font-semibold text-ink">
        {org?.name ?? "Organization"}
        {role && (
          <span className="ml-2.5 align-middle font-mono text-xs font-medium text-ink-3">
            {role}
          </span>
        )}
      </h1>
      <p className="mt-1 font-mono text-sm text-ink-3">{org?.slug}</p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink-2"
        >
          {notice}
        </p>
      )}
      {!vaultReady && (
        <p
          role="status"
          className="mt-4 rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-ink-2"
        >
          Your vault is locked in this tab.{" "}
          <Link href="/app" className="font-medium text-ink underline decoration-line-strong underline-offset-4">
            Unlock at Repositories
          </Link>{" "}
          to create repositories here.
        </p>
      )}

      <section aria-labelledby="org-repos-heading" className="mt-8">
        <h2 id="org-repos-heading" className="font-medium text-ink">
          Repositories
        </h2>
        <div className="mt-3 overflow-hidden rounded-lg border border-line bg-surface">
          {repos.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-2">
              No repositories in this organization yet.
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
                        {repo.slug}
                      </span>
                      <span className="block truncate text-sm text-ink-3">
                        {repo.name} · access: {repo.access}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-ink-3">encrypted</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={onCreateRepo}
          className="mt-3 flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label htmlFor="org-repo-name" className="block text-sm font-medium text-ink">
              New repository in {org?.slug}
            </label>
            <input
              id="org-repo-name"
              value={newRepoName}
              onChange={(e) => setNewRepoName(e.target.value)}
              placeholder="api"
              maxLength={80}
              disabled={!vaultReady}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={busy || !vaultReady || !newRepoName.trim()}
            className={primaryClass}
          >
            <Plus size={15} /> Create
          </button>
        </form>
      </section>

      <section aria-labelledby="org-members-heading" className="mt-10">
        <h2 id="org-members-heading" className="font-medium text-ink">
          Members
        </h2>
        <div className="mt-3 overflow-hidden rounded-lg border border-line bg-surface">
          <ul className="divide-y divide-line">
            {members.map((member) => (
              <li key={member.user_id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {member.display_name ?? member.email ?? member.user_id}
                  </span>
                  <span className="block truncate text-xs text-ink-3">
                    {member.email} · role {member.role} ·{" "}
                    {member.has_identity ? "identity key ready" : "no identity key yet"}
                  </span>
                </span>
                {canManage && member.role !== "owner" &&
                  (armedRemove === member.user_id ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onRemove(member.user_id)}
                        className="press inline-flex h-8 items-center rounded-md bg-danger px-2.5 text-xs font-medium text-white disabled:opacity-50"
                      >
                        Confirm remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setArmedRemove(null)}
                        aria-label={`Cancel removing ${member.email ?? "member"}`}
                        className="press inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink"
                      >
                        <X size={15} />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setArmedRemove(member.user_id)}
                      aria-label={`Remove ${member.email ?? "member"}`}
                      className="press inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-danger"
                    >
                      <Trash2 size={15} />
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        </div>

        {canManage && (
          <form
            onSubmit={onInvite}
            className="mt-3 flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label htmlFor="invite-email" className="block text-sm font-medium text-ink">
                Invite by email
              </label>
              <input
                id="invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className={inputClass}
              />
            </div>
            <div className="w-full sm:w-40">
              <label htmlFor="invite-role" className="block text-sm font-medium text-ink">
                Role
              </label>
              <select
                id="invite-role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as "member" | "admin")}
                className="mt-1.5 h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm text-ink focus:border-ink"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" disabled={busy || !inviteEmail.trim()} className={primaryClass}>
              Add member
            </button>
          </form>
        )}
        <p className="mt-2.5 text-xs text-ink-3">
          Membership alone does not decrypt anything. Repository keys are
          shared per-repository to each member&rsquo;s identity key from the
          repository page.
        </p>
      </section>
    </div>
  );
}
