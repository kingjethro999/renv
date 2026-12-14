"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Loader2, ShieldCheck, Terminal, X } from "lucide-react";

interface DeviceInfo {
  userCode: string;
  deviceName: string;
  status: string;
  expiresAt: string;
}

function CliAuthInner() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const [code, setCode] = useState(initialCode);
  const [info, setInfo] = useState<DeviceInfo | null>(null);
  const [done, setDone] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!initialCode) return;
    let cancelled = false;
    fetch(`/api/cli/device/info?code=${encodeURIComponent(initialCode)}`)
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as DeviceInfo;
      })
      .then((data) => {
        if (!cancelled && data) setInfo(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [initialCode]);

  const submit = async (decision: "approve" | "deny") => {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cli/device/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userCode: code.trim(), decision }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Could not update device code.");
      setDone(decision);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-12 pb-16">
      <div className="bezel-frame rounded-2xl border border-line-strong/60 p-1.5">
        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
            <Terminal size={20} />
          </span>

          <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-ink">
            Authorize Renv CLI
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            Approving grants this terminal an authenticated API session.
            Decryption still requires your vault passphrase locally on the
            device.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}

          {done ? (
            <div className="mt-6 rounded-xl border border-line bg-canvas p-5 text-center">
              {done === "approve" ? (
                <>
                  <ShieldCheck size={22} className="mx-auto text-pine" />
                  <p className="mt-2 text-sm font-medium text-ink">
                    Device authorized
                  </p>
                  <p className="mt-1 text-xs text-ink-2">
                    Return to your terminal; `renv login` will complete
                    automatically.
                  </p>
                </>
              ) : (
                <>
                  <X size={22} className="mx-auto text-danger" />
                  <p className="mt-2 text-sm font-medium text-ink">
                    Request denied
                  </p>
                  <p className="mt-1 text-xs text-ink-2">
                    No session token was issued for {code.toUpperCase()}.
                  </p>
                </>
              )}
              <Link
                href="/app"
                className="mt-4 inline-block text-sm font-medium text-ink underline decoration-line-strong underline-offset-4"
              >
                Back to repositories
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="cli-code" className="block text-sm font-medium text-ink">
                  Device verification code
                </label>
                <input
                  id="cli-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="RENV-XXXX"
                  className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 font-mono text-base font-semibold tracking-wider text-ink uppercase focus:border-ink focus:outline-none"
                />
              </div>

              {info && (
                <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 font-mono text-xs text-ink-2">
                  Device: <span className="text-ink">{info.deviceName}</span> ·
                  Status: <span className="text-ink">{info.status}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busy || !code.trim()}
                  onClick={() => void submit("deny")}
                  className="press inline-flex h-11 items-center justify-center rounded-lg border border-line bg-surface text-sm font-medium text-ink-2 hover:border-ink hover:text-ink disabled:opacity-50"
                >
                  Deny
                </button>
                <button
                  type="button"
                  disabled={busy || !code.trim()}
                  onClick={() => void submit("approve")}
                  className="press inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-ink text-sm font-medium text-white hover:opacity-85 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Check size={15} />
                  )}
                  Approve CLI
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CliAuthPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md pt-10">
          <div className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
        </div>
      }
    >
      <CliAuthInner />
    </Suspense>
  );
}
