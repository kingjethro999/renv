"use client";

import { useState } from "react";
import { Plus, Shield, Trash2, Users, X } from "lucide-react";
import { getIdentityPrivate, wrapForRecipient } from "@/lib/vault";
import type { PolicyRow, Repo, ShareView } from "./types";

interface LookupHit {
  userId: string;
  email: string | null;
  displayName: string | null;
  publicKey: string | null;
}

interface OrgMemberView {
  user_id: string;
  email: string | null;
  display_name: string | null;
  role: string;
  has_identity: boolean;
}

export function AccessPanel({
  repo,
  repoDek,
  meId,
  identityReady,
  shares,
  policies,
  onReloadShares,
  onReloadPolicies,
  onError,
}: {
  repo: Repo;
  repoDek: CryptoKey;
  meId: string | undefined;
  identityReady: boolean;
  shares: ShareView[];
  policies: PolicyRow[];
  onReloadShares: () => Promise<void>;
  onReloadPolicies: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [shareEmail, setShareEmail] = useState("");
  const [lookup, setLookup] = useState<LookupHit | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [armedRevoke, setArmedRevoke] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [subjectEmail, setSubjectEmail] = useState("*");
  const [policyAction, setPolicyAction] = useState("variables:create");
  const [policyResource, setPolicyResource] = useState("production/*");
  const [policyEffect, setPolicyEffect] = useState<"allow" | "deny">("deny");

  const onLookup = async () => {
    setLookup(null);
    setLookupError(null);
    setShareMsg(null);
    if (!shareEmail.includes("@")) {
      setLookupError("Enter a valid email address.");
      return;
    }
    try {
      const res = await fetch(
        `/api/users/lookup?email=${encodeURIComponent(shareEmail.trim())}`
      );
      const data = (await res.json().catch(() => null)) as
        | (LookupHit & { error?: string })
        | null;
      if (!res.ok) {
        setLookupError(data?.error ?? "No account found for that email.");
        return;
      }
      setLookup(data);
    } catch {
      setLookupError("Lookup failed. Try again.");
    }
  };

  const shareWith = async (grantee: LookupHit) => {
    const identity = getIdentityPrivate();
    if (!identity || !grantee.publicKey) return;
    setBusy(true);
    setShareMsg(null);
    try {
      const wrappedKey = await wrapForRecipient(
        repoDek,
        identity,
        grantee.publicKey
      );
      const res = await fetch(`/api/repos/${repo.id}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ granteeUserId: grantee.userId, wrappedKey }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not share.");
      setShareMsg(
        `Repository key shared to ${grantee.email ?? "collaborator"}. They can now decrypt on their devices.`
      );
      setLookup(null);
      setShareEmail("");
      await onReloadShares();
    } catch (err) {
      setShareMsg(err instanceof Error ? err.message : "Could not share.");
    } finally {
      setBusy(false);
    }
  };

  const shareToOrg = async () => {
    const identity = getIdentityPrivate();
    if (!identity || !repo.org_id) return;
    setBusy(true);
    setShareMsg(null);
    try {
      const res = await fetch(`/api/organizations/${repo.org_id}`);
      if (!res.ok) throw new Error("Could not load organization members.");
      const data = (await res.json()) as { members: OrgMemberView[] };
      const already = new Set(shares.map((s) => s.grantee_user_id));
      let shared = 0;
      let skipped = 0;
      for (const member of data.members) {
        if (member.user_id === meId || already.has(member.user_id)) continue;
        if (!member.has_identity) {
          skipped += 1;
          continue;
        }
        const pkRes = await fetch(`/api/users/${member.user_id}/public-key`);
        if (!pkRes.ok) {
          skipped += 1;
          continue;
        }
        const { publicKey } = (await pkRes.json()) as { publicKey: string };
        const wrappedKey = await wrapForRecipient(repoDek, identity, publicKey);
        const shareRes = await fetch(`/api/repos/${repo.id}/shares`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ granteeUserId: member.user_id, wrappedKey }),
        });
        if (shareRes.ok) shared += 1;
        else skipped += 1;
      }
      setShareMsg(
        `Shared with ${shared} member${shared === 1 ? "" : "s"}` +
          (skipped > 0 ? `; skipped ${skipped} without an identity key.` : ".")
      );
      await onReloadShares();
    } catch (err) {
      setShareMsg(
        err instanceof Error ? err.message : "Could not share to organization."
      );
    } finally {
      setBusy(false);
    }
  };

  const revokeShare = async (shareId: string) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repo.id}/shares/${shareId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not revoke share.");
      await onReloadShares();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not revoke share.");
    } finally {
      setBusy(false);
      setArmedRevoke(null);
    }
  };

  const onCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repo.id}/policies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectEmail: subjectEmail.trim(),
          action: policyAction,
          resource: policyResource.trim(),
          effect: policyEffect,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not add policy.");
      await onReloadPolicies();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not add policy.");
    } finally {
      setBusy(false);
    }
  };

  const onDeletePolicy = async (policyId: string) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/repos/${repo.id}/policies`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ policyId }),
      });
      if (!res.ok) throw new Error("Could not delete policy.");
      await onReloadPolicies();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not delete policy.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";

  return (
    <div className="space-y-6">
      {/* ECDH Collaborator Key Shares */}
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-medium text-ink">
          <Users size={16} className="text-pine" /> Key sharing (ECDH P-256)
        </h2>
        <p className="mt-1.5 max-w-[66ch] text-sm leading-relaxed text-ink-2">
          Sharing wraps this repository&rsquo;s key to a collaborator&rsquo;s
          identity key. They decrypt on their own devices while the server
          stores the wrapped blob only. Revoking removes their wrapped key; it
          cannot un-copy values already downloaded.
        </p>

        {shares.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
            {shares.map((share) => (
              <li
                key={share.id}
                className="flex items-center gap-3 px-3.5 py-2.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {share.grantee_display_name ??
                      share.grantee_email ??
                      share.grantee_user_id}
                  </span>
                  <span className="block truncate text-xs text-ink-3">
                    {share.grantee_email} · shared{" "}
                    <span className="tnum">
                      {new Date(share.created_at).toLocaleDateString()}
                    </span>
                  </span>
                </span>
                {armedRevoke === share.id ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void revokeShare(share.id)}
                      className="press inline-flex h-8 items-center rounded-md bg-danger px-2.5 text-xs font-medium text-white disabled:opacity-50"
                    >
                      Confirm revoke
                    </button>
                    <button
                      type="button"
                      onClick={() => setArmedRevoke(null)}
                      className="press inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink"
                      aria-label="Cancel revoke"
                    >
                      <X size={15} />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setArmedRevoke(share.id)}
                    className="press inline-flex h-8 items-center rounded-md border border-line px-2.5 text-xs font-medium text-ink-2 transition-colors hover:border-danger hover:text-danger"
                  >
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="share-email" className="block text-xs font-medium text-ink-2">
              Collaborator email
            </label>
            <input
              id="share-email"
              type="email"
              value={shareEmail}
              onChange={(e) => setShareEmail(e.target.value)}
              placeholder="teammate@company.com"
              className={inputClass}
            />
          </div>
          <button
            type="button"
            onClick={() => void onLookup()}
            disabled={busy || !identityReady}
            className="press inline-flex h-10 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
          >
            Look up
          </button>
        </div>

        {!identityReady && (
          <p className="mt-2 text-xs text-ink-3">
            Your identity key is not active in this tab; unlock again to enable
            sharing.
          </p>
        )}
        {lookupError && (
          <p role="alert" className="mt-2.5 text-sm text-danger">
            {lookupError}
          </p>
        )}
        {lookup && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3.5 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink">
                {lookup.displayName ?? lookup.email}
              </span>
              <span className="block truncate text-xs text-ink-3">
                {lookup.email} ·{" "}
                {lookup.publicKey
                  ? "identity key ready"
                  : "no identity key yet (ask them to unlock their vault once)"}
              </span>
            </span>
            <button
              type="button"
              disabled={busy || !lookup.publicKey || !identityReady}
              onClick={() => void shareWith(lookup)}
              className="press inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50"
            >
              Share key
            </button>
          </div>
        )}
        {shareMsg && (
          <p role="status" className="mt-2.5 text-sm text-ink-2">
            {shareMsg}
          </p>
        )}

        {repo.org_id && (
          <div className="mt-4 border-t border-line pt-4">
            <button
              type="button"
              disabled={busy || !identityReady}
              onClick={() => void shareToOrg()}
              className="press inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
            >
              <Users size={15} /> Share to all organization members with keys
            </button>
            <p className="mt-2 text-xs text-ink-3">
              Wraps the key individually for every member who has an identity
              key. Members without one are skipped.
            </p>
          </div>
        )}
      </section>

      {/* IAM Policies */}
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-medium text-ink">
          <Shield size={16} className="text-pine" /> IAM policies
        </h2>
        <p className="mt-1.5 max-w-[66ch] text-sm leading-relaxed text-ink-2">
          Scoped rules evaluated before mutations and listing. Explicit{" "}
          <code className="font-mono text-xs text-ink">deny</code> rules always
          override matching allows for collaborators.
        </p>

        {policies.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[480px]">
              <thead>
                <tr className="border-b border-line bg-canvas text-left font-mono text-[11px] text-ink-3 uppercase">
                  <th className="px-3.5 py-2.5">Subject</th>
                  <th className="px-3.5 py-2.5">Action</th>
                  <th className="px-3.5 py-2.5">Resource</th>
                  <th className="px-3.5 py-2.5">Effect</th>
                  <th className="px-3.5 py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono text-xs">
                {policies.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3.5 py-2.5 text-ink">{p.subject_email}</td>
                    <td className="px-3.5 py-2.5 text-ink-2">{p.action}</td>
                    <td className="px-3.5 py-2.5 text-ink-2">{p.resource}</td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-medium uppercase ${
                          p.effect === "allow"
                            ? "bg-pine-soft text-pine-strong"
                            : "bg-ink text-white"
                        }`}
                      >
                        {p.effect}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onDeletePolicy(p.id)}
                        aria-label={`Delete policy for ${p.subject_email}`}
                        className="press inline-flex h-7 w-7 items-center justify-center rounded text-ink-3 hover:bg-surface-2 hover:text-danger"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form
          onSubmit={onCreatePolicy}
          className="mt-4 grid gap-3 sm:grid-cols-[1fr_170px_170px_110px_auto] sm:items-end"
        >
          <div>
            <label htmlFor="pol-sub" className="block text-xs font-medium text-ink-2">
              Subject email (or *)
            </label>
            <input
              id="pol-sub"
              value={subjectEmail}
              onChange={(e) => setSubjectEmail(e.target.value)}
              placeholder="*"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="pol-act" className="block text-xs font-medium text-ink-2">
              Action
            </label>
            <select
              id="pol-act"
              value={policyAction}
              onChange={(e) => setPolicyAction(e.target.value)}
              className={`${inputClass} font-mono text-xs`}
            >
              <option value="variables:create">variables:create</option>
              <option value="variables:delete">variables:delete</option>
              <option value="variables:list">variables:list</option>
              <option value="pullrequests:approve">pullrequests:approve</option>
              <option value="*">*</option>
            </select>
          </div>
          <div>
            <label htmlFor="pol-res" className="block text-xs font-medium text-ink-2">
              Resource
            </label>
            <input
              id="pol-res"
              value={policyResource}
              onChange={(e) => setPolicyResource(e.target.value)}
              placeholder="production/*"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="pol-eff" className="block text-xs font-medium text-ink-2">
              Effect
            </label>
            <select
              id="pol-eff"
              value={policyEffect}
              onChange={(e) =>
                setPolicyEffect(e.target.value as "allow" | "deny")
              }
              className={inputClass}
            >
              <option value="deny">Deny</option>
              <option value="allow">Allow</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || !subjectEmail.trim() || !policyResource.trim()}
            className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white hover:opacity-85 disabled:opacity-50"
          >
            <Plus size={15} /> Add rule
          </button>
        </form>
      </section>
    </div>
  );
}
