"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Loader2, Lock, MailCheck, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { Logo, LogoMark } from "@/components/Logo";
import { CipherParticleField } from "@/components/fx/CipherParticleField";
import {
  clearPendingProviderLink,
  completeMagicLink,
  firebaseConfigured,
  friendlyAuthError,
  getPendingProviderLink,
  sendMagicLink,
  signInEmail,
  signInGitHub,
  signInGoogle,
  signUpEmail,
  type PendingProviderLink,
} from "@/lib/firebase";

type Mode = "signin" | "signup" | "link";

const KEY_CHAIN = [
  { step: "01", label: "Device Passphrase", detail: "Entered locally, never transmitted" },
  { step: "02", label: "PBKDF2-SHA256 (600k)", detail: "Derives local key-wrapping key" },
  { step: "03", label: "AES-256-GCM Vault DEK", detail: "Wraps per-repository keys" },
  { step: "04", label: "ECDH P-256 Identity", detail: "Shares repository keys end to end" },
];

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5L1.3 17.3C3.3 21.3 7.3 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4L1.3 6.7C.5 8.3 0 10.1 0 12s.5 3.7 1.3 5.3l3.9-2.9z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l3.9 2.9c.9-2.8 3.5-4.9 6.8-4.9z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingLink, setPendingLink] = useState<PendingProviderLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkSent, setLinkSent] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (firebaseConfigured) {
        try {
          if (await completeMagicLink()) {
            if (!cancelled) router.replace("/app");
            return;
          }
        } catch (err) {
          if (!cancelled) setError(friendlyAuthError(err));
        }
      }
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok && !cancelled) router.replace("/app");
      } catch {
        /* not signed in */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await fn();
      setPendingLink(null);
      router.replace("/app");
      router.refresh();
    } catch (err) {
      setPendingLink(getPendingProviderLink());
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const onPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() =>
      mode === "signup"
        ? signUpEmail(email.trim(), password)
        : signInEmail(email.trim(), password)
    );
  };

  const onLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await sendMagicLink(email.trim());
      setLinkSent(true);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const disabled = busy || !firebaseConfigured;
  const inputClass =
    "mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-ink focus:outline-none";
  const labelClass = "block text-sm font-medium text-ink";
  const socialClass =
    "press flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-line bg-surface text-sm font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <main className="grid min-h-screen bg-canvas lg:grid-cols-[0.95fr_1.05fr]">
      {/* Left obsidian security showcase (desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-night-line bg-night p-10 text-night-ink lg:flex">
        <CipherParticleField theme="dark" density={40} className="opacity-60" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" aria-label="Renv home" className="inline-flex items-center gap-2.5">
            <LogoMark size={30} />
            <span className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-night-ink">
              renv
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-night-line bg-night-surface px-3 py-1 font-mono text-[11px] text-mint">
            <ShieldCheck size={12} />
            Zero-knowledge vault
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-md py-12">
          <h2 className="title text-3xl font-semibold text-night-ink">
            Identity proves who you are. Your vault key proves what you can read.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-night-ink-2">
            Firebase confirms your account session, while encryption keys are
            derived and held in memory on your device alone.
          </p>

          <div className="mt-8 space-y-2.5">
            {KEY_CHAIN.map((item) => (
              <div
                key={item.step}
                className="flex items-center gap-3 rounded-xl border border-night-line bg-night-surface/85 px-4 py-3 backdrop-blur-xs"
              >
                <span className="font-mono text-xs text-mint">{item.step}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs font-medium text-night-ink">
                    {item.label}
                  </p>
                  <p className="text-xs text-night-ink-2">{item.detail}</p>
                </div>
                <KeyRound size={14} className="shrink-0 text-night-ink-2" />
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 font-mono text-xs text-night-ink-2">
          MIT licensed · Ciphertext only on server
        </p>
      </aside>

      {/* Right auth surface */}
      <div className="flex flex-col justify-between px-4 py-8 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 transition-colors hover:text-ink"
          >
            <ArrowLeft size={15} />
            Back to Renv
          </Link>
          <Link href="/" aria-label="Renv home" className="lg:hidden">
            <Logo size={28} />
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-[380px] py-8">
          <div className="flex items-center gap-2 font-mono text-[11px] text-pine">
            <Lock size={12} />
            End-to-end encrypted workspace
          </div>

          <h1 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
            {mode === "signup"
              ? "Create your account"
              : mode === "link"
                ? "Email sign-in link"
                : "Sign in to Renv"}
          </h1>
          <p className="mt-1.5 text-sm text-ink-2">
            {mode === "link"
              ? "We will email a one-time sign-in link with no password needed."
              : "Your vault passphrase is set separately on your device so Renv servers never see keys or values."}
          </p>

          {!firebaseConfigured && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm text-ink-2"
            >
              Firebase is not configured in this deployment (NEXT_PUBLIC_FIREBASE_*). Sign-in is
              disabled until those environment variables are set.
            </p>
          )}

          {pendingLink ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-warn/30 bg-warn-bg px-3.5 py-3 text-sm text-warn"
            >
              <p className="font-medium text-ink">Link {pendingLink.providerLabel} to your existing account</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">
                {pendingLink.email ?? "This email"} is already registered with another provider
                (likely Google). Sign in once below to link {pendingLink.providerLabel} automatically.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void run(signInGoogle)}
                  className="press inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
                >
                  <GoogleMark />
                  Continue with Google &amp; link {pendingLink.providerLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearPendingProviderLink();
                    setPendingLink(null);
                    setError(null);
                  }}
                  className="px-2 py-1 text-xs font-medium text-ink-3 hover:text-ink"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : (
            error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            )
          )}

          {mode !== "link" && (
            <div
              className="mt-6 grid grid-cols-2 rounded-lg border border-line bg-surface p-0.5"
              role="tablist"
              aria-label="Sign in or create account"
            >
              {(["signin", "signup"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setError(null);
                  }}
                  className={`press rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    mode === m ? "bg-ink text-white" : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>
          )}

          {linkSent ? (
            <div className="mt-6 rounded-lg border border-line bg-surface px-4 py-4 text-center">
                  <MailCheck size={20} className="mx-auto text-pine" />
                  <p className="mt-2 text-sm font-medium text-ink">
                    Check your inbox
                  </p>
                  <p className="mt-1 text-sm text-ink-2">
                    We sent a sign-in link to{" "}
                    <span className="font-medium text-ink">{email}</span>. Open
                    it on this device before it expires.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLinkSent(false);
                      setMode("signin");
                    }}
                    className="mt-3 text-sm font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                  >
                    Use password instead
                  </button>
                </div>
              ) : mode === "link" ? (
                <form onSubmit={onLinkSubmit} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={disabled}
                    className="press flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy && <Loader2 size={16} className="animate-spin" />}
                    Email me a sign-in link
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="w-full text-center text-sm font-medium text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink"
                  >
                    Back to password sign-in
                  </button>
                </form>
              ) : (
                <>
                  <form onSubmit={onPasswordSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="email" className={labelClass}>
                        Email
                      </label>
                      <input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="password" className={labelClass}>
                        Password
                      </label>
                      <input
                        id="password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete={
                          mode === "signup" ? "new-password" : "current-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••"
                        className={inputClass}
                      />
                      {mode === "signup" && (
                        <p className="mt-1.5 text-xs text-ink-3">
                          Minimum 6 characters. Your vault passphrase on the next
                          screen is separate and should be stronger.
                        </p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={disabled}
                      className="press flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy && <Loader2 size={16} className="animate-spin" />}
                      {mode === "signup" ? "Create account" : "Sign in"}
                    </button>
                  </form>

                  <div className="my-5 flex items-center gap-3" aria-hidden="true">
                    <span className="h-px flex-1 bg-line" />
                    <span className="font-mono text-[11px] tracking-wide text-ink-3 uppercase">
                      or continue with
                    </span>
                    <span className="h-px flex-1 bg-line" />
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void run(signInGoogle)}
                      className={socialClass}
                    >
                      <GoogleMark />
                      Continue with Google
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void run(signInGitHub)}
                      className={socialClass}
                    >
                      <Image
                        src="/integrations/github.svg"
                        alt=""
                        width={18}
                        height={18}
                      />
                      Continue with GitHub
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMode("link");
                      setError(null);
                    }}
                    className="mt-5 w-full text-center text-sm font-medium text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink"
                  >
                    Email me a passwordless sign-in link instead
                  </button>
                </>
              )}
        </div>

        <p className="text-center text-xs leading-relaxed text-ink-3">
          Authentication by Firebase. Encryption keys never leave your device.
        </p>
      </div>
    </main>
  );
}
