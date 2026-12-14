"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FolderGit2, KeyRound, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { generateDek, getVaultDek, wrapRepoKey } from "@/lib/vault";
import { SpotlightCard } from "@/components/fx/SpotlightCard";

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
      setNotice(
        "Member added. Share repository keys from each repository's Access & IAM tab so they can decrypt."
      );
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
        "Repository created. Open it and share its key to organization members so teammates can decrypt."
      );
      await loadRepos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create repository.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";
  const primaryClass =
    "press inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";
  const canManage = role === "owner" || role === "admin";

  if (!org && !error) {
    return (
      <div className="mx-auto w-full max-w-[1280px] space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-16 animate-pulse rounded-xl border border-line bg-surface" />
        <div className="h-40 animate-pulse rounded-xl border border-line bg-surface" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Link
          href="/app"
          className="text-sm font-medium text-ink-3 underline decoration-line-strong underline-offset-4 hover:text-ink"
        >
          All repositories
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="title text-2xl font-semibold text-ink sm:text-3xl">
            {org?.name ?? "Organization"}
          </h1>
          {role && (
            <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink-2 uppercase">
              {role}
            </span>
          )}
        </div>
        <p className="mt-1 font-mono text-sm text-ink-3">{org?.slug}</p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-pine/30 bg-pine-soft/45 px-3.5 py-2.5 text-sm text-pine-strong"
        >
          {notice}
        </p>
      )}
      {!vaultReady && (
        <p
          role="status"
          className="rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-2"
        >
          Your vault is locked in this tab.{" "}
          <Link
            href="/app"
            className="font-medium text-ink underline decoration-line-strong underline-offset-4"
          >
            Unlock at Repositories
          </Link>{" "}
          to create repositories here.
        </p>
      )}

      {/* Organization Repositories */}
      <section aria-labelledby="org-repos-heading" className="space-y-4">
        <h2 id="org-repos-heading" className="text-lg font-semibold text-ink">
          Repositories
        </h2>

        {repos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center text-sm text-ink-2">
            No repositories in this organization yet.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {repos.map((repo) => (
              <Link key={repo.id} href={`/app/repos/${repo.id}`} className="block">
                <SpotlightCard className="h-full p-4">
                  <div className="flex items-start justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
                      <FolderGit2 size={15} />
                    </span>
                    <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-2 uppercase">
                      {repo.access}
                    </span>
                  </div>
                  <p className="mt-3 truncate font-mono text-sm font-semibold text-ink">
                    {repo.slug}
                  </p>
                  <p className="mt-1 truncate text-xs text-ink-3">{repo.name}</p>
                  <p className="mt-3 flex items-center gap-1 font-mono text-[11px] text-pine">
                    <ShieldCheck size={12} /> encrypted
                  </p>
                </SpotlightCard>
              </Link>
            ))}
          </div>
        )}

        <form
          onSubmit={onCreateRepo}
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-end"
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

      {/* Organization Members */}
      <section aria-labelledby="org-members-heading" className="space-y-4 border-t border-line pt-8">
        <h2 id="org-members-heading" className="text-lg font-semibold text-ink">
          Members
        </h2>

        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <ul className="divide-y divide-line">
            {members.map((member) => (
              <li
                key={member.user_id}
                className="flex flex-wrap items-center gap-3 px-4 py-3.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {member.display_name ?? member.email ?? member.user_id}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-3">
                    <span>{member.email}</span>
                    <span>·</span>
                    <span className="font-mono uppercase">{member.role}</span>
                    <span>·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono ${
                        member.has_identity ? "text-pine" : "text-ink-3"
                      }`}
                    >
                      <KeyRound size={11} />
                      {member.has_identity
                        ? "identity key ready"
                        : "no identity key yet"}
                    </span>
                  </span>
                </span>

                {canManage &&
                  member.role !== "owner" &&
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
            className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-end"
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
                onChange={(e) =>
                  setInviteRole(e.target.value as "member" | "admin")
                }
                className={inputClass}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={busy || !inviteEmail.trim()}
              className={primaryClass}
            >
              Add member
            </button>
          </form>
        )}

        <p className="text-xs text-ink-3">
          Membership alone does not decrypt anything. Repository keys are shared
          per repository to each member&rsquo;s identity key from the repository
          page.
        </p>
      </section>
    </div>
  );
}
