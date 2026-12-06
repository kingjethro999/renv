"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import Image from "next/image";
import { Logo } from "@/components/Logo";
import {
  completeMagicLink,
  firebaseConfigured,
  friendlyAuthError,
  sendMagicLink,
  signInEmail,
  signInGitHub,
  signInGoogle,
  signUpEmail,
} from "@/lib/firebase";

type Mode = "signin" | "signup" | "link";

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
        /* not signed in — stay */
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
      router.replace("/app");
      router.refresh();
    } catch (err) {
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
    "mt-1.5 h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink";
  const labelClass = "block text-sm font-medium text-ink";
  const socialClass =
    "press flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-line bg-surface text-sm font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Link href="/" aria-label="Renv home">
            <Logo size={34} />
          </Link>
        </div>

        <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
            {mode === "signup"
              ? "Create your account"
              : mode === "link"
                ? "Email sign-in link"
                : "Sign in to Renv"}
          </h1>
          <p className="mt-1.5 text-sm text-ink-2">
            {mode === "link"
              ? "We’ll email you a one-time sign-in link. No password needed."
              : "Your vault passphrase is set separately, on your device. Renv servers never see your keys or your values."}
          </p>

          {!firebaseConfigured && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-line bg-surface-2 px-3 py-2.5 text-sm text-ink-2"
            >
              Firebase is not configured in this deployment
              (NEXT_PUBLIC_FIREBASE_*). Sign-in is disabled until those
              environment variables are set.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}

          {mode !== "link" && (
            <div
              className="mt-6 grid grid-cols-2 rounded-md border border-line p-0.5"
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
                  className={`press rounded px-3 py-2 text-sm font-medium transition-colors ${
                    mode === m
                      ? "bg-ink text-white"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>
          )}

          {linkSent ? (
            <div className="mt-6 rounded-md border border-line bg-surface-2 px-4 py-4 text-center">
              <MailCheck size={20} className="mx-auto text-pine" />
              <p className="mt-2 text-sm font-medium text-ink">
                Check your inbox
              </p>
              <p className="mt-1 text-sm text-ink-2">
                We sent a sign-in link to{" "}
                <span className="font-medium text-ink">{email}</span>. It
                expires soon — open it on this device to finish.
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
                className="press flex h-11 w-full items-center justify-center gap-2 rounded-md bg-ink text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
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
                      Minimum 6 characters. Your vault passphrase (next step)
                      is separate and should be much stronger.
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={disabled}
                  className="press flex h-11 w-full items-center justify-center gap-2 rounded-md bg-ink text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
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
                  <Image src="/integrations/github.svg" alt="" width="18" height="18" />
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

        <p className="mt-6 text-center text-xs leading-relaxed text-ink-3">
          Authentication by Firebase. Encryption keys never leave your
          device.
        </p>
      </div>
    </main>
  );
}
