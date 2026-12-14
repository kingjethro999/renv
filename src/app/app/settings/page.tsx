"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  Terminal,
  User,
} from "lucide-react";
import { CopyCommand } from "@/components/CopyCommand";
import { timeAgo } from "@/lib/time";
import {
  clearVaultDek,
  getVaultDek,
  rotateVaultPassphrase,
  setVaultDek,
} from "@/lib/vault";

interface MeResponse {
  user: {
    id: string;
    email: string | null;
    displayName: string | null;
  };
  vault: {
    setup: boolean;
    salt: string | null;
    wrappedVaultKey: string | null;
    identity?: {
      publicKey: string | null;
      wrappedIdentityKey: string | null;
    };
  };
}

interface SessionItem {
  id: string;
  expiresAt: string;
  current: boolean;
}

type SettingsTab = "profile" | "vault" | "sessions";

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

export default function AccountSettingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<SettingsTab>("profile");
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [unlockedInTab, setUnlockedInTab] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [copiedPub, setCopiedPub] = useState(false);

  const [sessionBusyId, setSessionBusyId] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [meRes, sessRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/account/sessions", { cache: "no-store" }),
        ]);
        if (meRes.status === 401) {
          if (!cancelled) router.replace("/login");
          return;
        }
        if (!meRes.ok) throw new Error("Could not load account settings.");
        const meData = (await meRes.json()) as MeResponse;
        if (cancelled) return;
        setMe(meData);
        setDisplayName(meData.user.displayName ?? "");
        setUnlockedInTab(Boolean(getVaultDek()));
        if (sessRes.ok) {
          const sData = (await sessRes.json()) as { sessions: SessionItem[] };
          if (!cancelled) setSessions(sData.sessions ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setProfileError(
            err instanceof Error ? err.message : "Failed to load settings."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const onSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileBusy(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        user?: { displayName: string | null };
      } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not update profile.");
      const nextName = data?.user?.displayName ?? null;
      setMe((prev) =>
        prev ? { ...prev, user: { ...prev.user, displayName: nextName } } : prev
      );
      setDisplayName(nextName ?? "");
      setProfileNotice("Profile updated.");
      router.refresh();
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Could not update profile."
      );
    } finally {
      setProfileBusy(false);
    }
  };

  const onRotatePassphrase = async (e: React.FormEvent) => {
    e.preventDefault();
    setVaultNotice(null);
    setVaultError(null);
    if (!me?.vault.wrappedVaultKey) {
      setVaultError("Set up your vault on the dashboard before rotating it.");
      return;
    }
    if (newPass.length < 10) {
      setVaultError("New vault passphrase must be at least 10 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setVaultError("New passphrases do not match.");
      return;
    }
    setVaultBusy(true);
    try {
      const rotated = await rotateVaultPassphrase(
        currentPass,
        newPass,
        me.vault.wrappedVaultKey
      );
      const res = await fetch("/api/vault/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salt: rotated.salt,
          wrappedVaultKey: rotated.wrappedVaultKey,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        throw new Error(data?.error ?? "Could not save rotated vault key.");
      }
      setVaultDek(rotated.dek);
      setUnlockedInTab(true);
      setMe((prev) =>
        prev
          ? {
              ...prev,
              vault: {
                ...prev.vault,
                setup: true,
                salt: rotated.salt,
                wrappedVaultKey: rotated.wrappedVaultKey,
              },
            }
          : prev
      );
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setVaultNotice(
        "Vault passphrase rotated locally. All repository and shared keys remain intact."
      );
    } catch (err) {
      setVaultError(
        err instanceof Error &&
          err.message !== "Invalid wrapped vault key format"
          ? err.message
          : "Current passphrase is incorrect."
      );
    } finally {
      setVaultBusy(false);
    }
  };

  const onLockTabVault = () => {
    clearVaultDek();
    setUnlockedInTab(false);
    setVaultNotice("Cleared unlocked keys from this browser tab.");
  };

  const copyPublicKey = async () => {
    const pk = me?.vault.identity?.publicKey;
    if (!pk) return;
    try {
      await navigator.clipboard.writeText(pk);
      setCopiedPub(true);
      setTimeout(() => setCopiedPub(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const revokeSession = async (sessionId: string) => {
    setSessionBusyId(sessionId);
    setSessionNotice(null);
    setSessionError(null);
    try {
      const res = await fetch("/api/account/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        sessions?: SessionItem[];
      } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not revoke session.");
      setSessions(data?.sessions ?? []);
      setSessionNotice(`Revoked session ${sessionId}.`);
    } catch (err) {
      setSessionError(
        err instanceof Error ? err.message : "Could not revoke session."
      );
    } finally {
      setSessionBusyId(null);
    }
  };

  const revokeOtherSessions = async () => {
    setSessionBusyId("all");
    setSessionNotice(null);
    setSessionError(null);
    try {
      const res = await fetch("/api/account/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allOthers: true }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        revoked?: number;
        sessions?: SessionItem[];
      } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not revoke sessions.");
      setSessions(data?.sessions ?? []);
      setSessionNotice(
        `Signed out ${data?.revoked ?? 0} other active session(s).`
      );
    } catch (err) {
      setSessionError(
        err instanceof Error ? err.message : "Could not revoke sessions."
      );
    } finally {
      setSessionBusyId(null);
    }
  };

  const strength = passphraseStrength(newPass);
  const inputClass =
    "mt-1.5 h-9 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:bg-surface focus:outline-none";

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1280px] space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded bg-surface-2" />
        <div className="h-64 animate-pulse rounded-md border border-line bg-surface" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-line pb-5">
        <h1 className="text-2xl font-semibold text-ink">Account settings</h1>
        <p className="mt-1 text-sm text-ink-2">
          Manage your profile, zero-knowledge vault passphrase, and active web
          and CLI sessions.
        </p>
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Account settings sections" className="space-y-1">
          {(
            [
              { id: "profile", label: "Public profile", icon: User },
              { id: "vault", label: "Vault & encryption", icon: ShieldCheck },
              { id: "sessions", label: "Sessions & CLI", icon: Terminal },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? "bg-surface-2 font-semibold text-ink"
                    : "text-ink-2 hover:bg-surface-2/60 hover:text-ink"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-pine"
                  />
                )}
                <Icon
                  size={15}
                  className={active ? "text-ink" : "text-ink-3"}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-6">
          {tab === "profile" && (
            <section className="rounded-md border border-line bg-surface">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-base font-semibold text-ink">
                  Public profile
                </h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  Used across repository breadcrumbs, commits, and pull request
                  reviews.
                </p>
              </div>
              <form onSubmit={onSaveProfile} className="space-y-4 p-5">
                {profileNotice && (
                  <p
                    role="status"
                    className="rounded-md border border-pine/25 bg-pine-soft px-3.5 py-2 text-sm text-pine-strong"
                  >
                    {profileNotice}
                  </p>
                )}
                {profileError && (
                  <p
                    role="alert"
                    className="rounded-md border border-danger/30 bg-danger-bg px-3.5 py-2 text-sm text-danger"
                  >
                    {profileError}
                  </p>
                )}

                <div className="max-w-md">
                  <label
                    htmlFor="settings-display-name"
                    className="block text-sm font-medium text-ink"
                  >
                    Display name
                  </label>
                  <input
                    id="settings-display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    placeholder="Your name"
                    className={inputClass}
                  />
                </div>

                <div className="max-w-md">
                  <label
                    htmlFor="settings-email"
                    className="block text-sm font-medium text-ink"
                  >
                    Primary email
                  </label>
                  <input
                    id="settings-email"
                    readOnly
                    value={me?.user.email ?? ""}
                    className={`${inputClass} cursor-not-allowed font-mono text-ink-2`}
                  />
                  <p className="mt-1 text-xs text-ink-3">
                    Managed by Firebase identity sign-in.
                  </p>
                </div>

                <div className="max-w-md">
                  <span className="block text-sm font-medium text-ink">
                    Account ID
                  </span>
                  <code className="mt-1.5 block rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink-2">
                    {me?.user.id}
                  </code>
                </div>

                <div className="border-t border-line pt-4">
                  <button
                    type="submit"
                    disabled={profileBusy}
                    className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3.5 text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
                  >
                    {profileBusy && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    Update profile
                  </button>
                </div>
              </form>
            </section>
          )}

          {tab === "vault" && (
            <div className="space-y-6">
              <section className="rounded-md border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      Vault status &amp; identity key
                    </h2>
                    <p className="mt-0.5 text-sm text-ink-2">
                      PBKDF2-SHA256 (600,000 iterations) + AES-256-GCM wrapping
                      inside this browser tab.
                    </p>
                  </div>
                  {unlockedInTab ? (
                    <button
                      type="button"
                      onClick={onLockTabVault}
                      className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-2"
                    >
                      <Lock size={13} />
                      Lock tab vault
                    </button>
                  ) : (
                    <Link
                      href="/app"
                      className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3 text-xs font-medium text-white transition-colors hover:bg-pine-strong"
                    >
                      Unlock vault
                    </Link>
                  )}
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-line bg-canvas p-3.5">
                      <p className="font-mono text-[11px] text-ink-3 uppercase">
                        Tab memory status
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            unlockedInTab ? "bg-pine" : "bg-ink-3"
                          }`}
                        />
                        {unlockedInTab ? "Unlocked locally" : "Locked"}
                      </p>
                    </div>
                    <div className="rounded-md border border-line bg-canvas p-3.5">
                      <p className="font-mono text-[11px] text-ink-3 uppercase">
                        Server vault blob
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-medium text-ink">
                        <KeyRound size={13} className="text-pine" />
                        {me?.vault.setup
                          ? "v1 wrapped key present"
                          : "Not initialized"}
                      </p>
                    </div>
                  </div>

                  {me?.vault.identity?.publicKey && (
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink">
                          ECDH P-256 public key (SPKI)
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyPublicKey()}
                          className="inline-flex items-center gap-1 font-mono text-xs text-pine hover:underline"
                        >
                          {copiedPub ? (
                            <>
                              <Check size={12} /> Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> Copy key
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="mt-1.5 overflow-x-auto rounded-md border border-line bg-canvas p-3 font-mono text-xs text-ink-2">
                        {me.vault.identity.publicKey}
                      </pre>
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-md border border-line bg-surface">
                <div className="border-b border-line px-5 py-4">
                  <h2 className="text-base font-semibold text-ink">
                    Change vault passphrase
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-2">
                    Re-wraps your existing vault DEK locally under a new
                    passphrase so all repository keys continue working.
                  </p>
                </div>

                <form onSubmit={onRotatePassphrase} className="space-y-4 p-5">
                  {vaultNotice && (
                    <p
                      role="status"
                      className="rounded-md border border-pine/25 bg-pine-soft px-3.5 py-2 text-sm text-pine-strong"
                    >
                      {vaultNotice}
                    </p>
                  )}
                  {vaultError && (
                    <p
                      role="alert"
                      className="rounded-md border border-danger/30 bg-danger-bg px-3.5 py-2 text-sm text-danger"
                    >
                      {vaultError}
                    </p>
                  )}

                  <div className="max-w-md">
                    <label
                      htmlFor="vault-current-pass"
                      className="block text-sm font-medium text-ink"
                    >
                      Current passphrase
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="vault-current-pass"
                        type={showCurrent ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={currentPass}
                        onChange={(e) => setCurrentPass(e.target.value)}
                        className={`${inputClass} mt-0 pr-9`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrent((v) => !v)}
                        aria-label={
                          showCurrent ? "Hide passphrase" : "Show passphrase"
                        }
                        className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-ink-3 hover:text-ink"
                      >
                        {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="max-w-md">
                    <label
                      htmlFor="vault-new-pass"
                      className="block text-sm font-medium text-ink"
                    >
                      New passphrase
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="vault-new-pass"
                        type={showNew ? "text" : "password"}
                        required
                        minLength={10}
                        autoComplete="new-password"
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="At least 10 characters"
                        className={`${inputClass} mt-0 pr-9`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew((v) => !v)}
                        aria-label={
                          showNew ? "Hide new passphrase" : "Show new passphrase"
                        }
                        className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-ink-3 hover:text-ink"
                      >
                        {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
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
                  </div>

                  <div className="max-w-md">
                    <label
                      htmlFor="vault-confirm-new-pass"
                      className="block text-sm font-medium text-ink"
                    >
                      Confirm new passphrase
                    </label>
                    <input
                      id="vault-confirm-new-pass"
                      type="password"
                      required
                      minLength={10}
                      autoComplete="new-password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div className="border-t border-line pt-4">
                    <button
                      type="submit"
                      disabled={vaultBusy || !me?.vault.setup}
                      className="press inline-flex h-8 items-center gap-1.5 rounded-md bg-pine px-3.5 text-sm font-medium text-white transition-colors hover:bg-pine-strong disabled:opacity-50"
                    >
                      {vaultBusy && (
                        <Loader2 size={14} className="animate-spin" />
                      )}
                      Rotate vault passphrase
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {tab === "sessions" && (
            <div className="space-y-6">
              <section className="rounded-md border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      Active sessions
                    </h2>
                    <p className="mt-0.5 text-sm text-ink-2">
                      Browser cookies and enrolled CLI Bearer tokens hashed with
                      SHA-256 server-side.
                    </p>
                  </div>
                  {sessions.filter((s) => !s.current).length > 0 && (
                    <button
                      type="button"
                      disabled={sessionBusyId !== null}
                      onClick={() => void revokeOtherSessions()}
                      className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-danger/30 bg-danger-bg px-3 text-xs font-medium text-danger transition-colors hover:border-danger disabled:opacity-50"
                    >
                      {sessionBusyId === "all" ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <LogOut size={13} />
                      )}
                      Revoke all other sessions
                    </button>
                  )}
                </div>

                <div className="p-5">
                  {sessionNotice && (
                    <p
                      role="status"
                      className="mb-4 rounded-md border border-pine/25 bg-pine-soft px-3.5 py-2 text-sm text-pine-strong"
                    >
                      {sessionNotice}
                    </p>
                  )}
                  {sessionError && (
                    <p
                      role="alert"
                      className="mb-4 rounded-md border border-danger/30 bg-danger-bg px-3.5 py-2 text-sm text-danger"
                    >
                      {sessionError}
                    </p>
                  )}

                  {sessions.length === 0 ? (
                    <p className="text-sm text-ink-2">
                      No active sessions found.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line rounded-md border border-line">
                      {sessions.map((sess) => (
                        <li
                          key={sess.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <code className="font-mono text-xs font-semibold text-ink">
                                session:{sess.id}
                              </code>
                              {sess.current && (
                                <span className="rounded-full border border-pine/30 bg-pine-soft px-2 py-px font-mono text-[11px] font-medium text-pine">
                                  Current session
                                </span>
                              )}
                            </div>
                            <p className="tnum mt-1 text-xs text-ink-3">
                              Expires{" "}
                              {new Date(sess.expiresAt).toLocaleDateString()} (
                              {timeAgo(sess.expiresAt).startsWith("on ")
                                ? timeAgo(sess.expiresAt)
                                : `active ${timeAgo(sess.expiresAt)}`}
                              )
                            </p>
                          </div>

                          {!sess.current && (
                            <button
                              type="button"
                              disabled={sessionBusyId !== null}
                              onClick={() => void revokeSession(sess.id)}
                              className="press inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 text-xs font-medium text-ink transition-colors hover:border-danger hover:text-danger disabled:opacity-50"
                            >
                              {sessionBusyId === sess.id && (
                                <Loader2 size={12} className="animate-spin" />
                              )}
                              Revoke
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <section className="rounded-md border border-line bg-surface p-5">
                <h2 className="text-base font-semibold text-ink">
                  Authorize CLI devices
                </h2>
                <p className="mt-1 text-sm text-ink-2">
                  Run <code className="font-mono text-ink">renv login</code> on
                  your workstation to mint a 30-day CLI session token, or approve
                  a pending code manually.
                </p>
                <CopyCommand command="renv login" className="mt-3 max-w-md" />
                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                  <Link
                    href="/app/cli-auth"
                    className="font-medium text-pine hover:underline"
                  >
                    Open device approval page
                  </Link>
                  <Link
                    href="/cli"
                    className="font-medium text-pine hover:underline"
                  >
                    CLI reference
                  </Link>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
