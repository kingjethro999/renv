"use client";

import { Eye, EyeOff, FileCode2, KeyRound, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "@/components/SplitHeading";

type ArchTab = "device" | "crypto" | "workspace";

const DEVICE_STEPS = [
  {
    step: "01",
    method: "POST /api/cli/device/start",
    title: "Mint a short-lived device code",
    detail:
      "The CLI generates an ephemeral code and opens /app/cli-auth?code=RENV-XXXX. Rate-limited to 20 starts per minute; expires in 10 minutes.",
  },
  {
    step: "02",
    method: "GET /api/cli/device/info",
    title: "Inspect device in your signed-in browser",
    detail:
      "Your browser loads deviceName and expiration via your authenticated web session before granting consent.",
  },
  {
    step: "03",
    method: "POST /api/cli/device/approve",
    title: "One-click approve or deny",
    detail:
      "Same-origin protection enforces user consent and logs cli.device.approve or cli.device.deny to the audit trail.",
  },
  {
    step: "04",
    method: "POST /api/cli/device/poll",
    title: "Exchange atomically for a Bearer token",
    detail:
      "Once approved, the CLI consumes the code once, receives a 30-day opaque token hashed with SHA-256 server-side, and writes mode 0600 credentials.",
  },
];

const WIRE_ROWS = [
  {
    layer: "Vault key wrap",
    goFn: "SetupVault / UnlockVault",
    tsFn: "setupVault / unlockVault",
    format: "v1$<salt>$<iv>$<tag>$<ct>",
    algo: "PBKDF2-SHA256 (600,000 iters) + AES-256-GCM",
    ramView: "256-bit vault DEK held in memory only while unlocking",
    wireView: "v1$n7hH2Q...$A1b2c3...$f8e9...$99d4a2...",
  },
  {
    layer: "Repository DEK",
    goFn: "WrapRepoKey / UnwrapRepoKey",
    tsFn: "wrapRepoKey / unwrapRepoKey",
    format: "v1$<iv>$<tag>$<ct>",
    algo: "AES-256-GCM wrapped by user vault DEK",
    ramView: "Per-repository 256-bit encryption key",
    wireView: "v1$0x9a41...$c23e...$74b1a8...",
  },
  {
    layer: "Field value",
    goFn: "EncryptField / DecryptField",
    tsFn: "encryptField / decryptField",
    format: "enc:v1$<iv>$<tag>$<ct>",
    algo: "AES-256-GCM with AAD renv:v1:<repoId>:<branch>:<env>:<name>",
    ramView: "STRIPE_SECRET_KEY=sk_live_51N9x...",
    wireView: "enc:v1$pL2k9A...$a018...$e78f3c...",
  },
  {
    layer: "Team share",
    goFn: "WrapForRecipient / UnwrapForRecipient",
    tsFn: "wrapForRecipient / unwrapForRecipient",
    format: "s1$<iv>$<tag>$<ct>",
    algo: "ECDH P-256 shared Z + AES-256-GCM with AAD renv:share:v1",
    ramView: "Wrapped repo key re-targeted for recipient SPKI",
    wireView: "s1$kM3wQp...$9c11...$5b20d7...",
  },
];

const DETECTION_CANDIDATES = [
  {
    path: ".env",
    kind: "dotenv",
    status: "Selected by --yes",
    sensitive: false,
  },
  {
    path: ".env.local",
    kind: "dotenv",
    status: "Selected by --yes",
    sensitive: false,
  },
  {
    path: "docker-compose.yml",
    kind: "compose",
    status: "Selected by --yes",
    sensitive: false,
  },
  {
    path: "config/settings.yaml",
    kind: "yaml",
    status: "Selected by --yes",
    sensitive: false,
  },
  {
    path: "certs/dev-private.key",
    kind: "key",
    status: "Flagged SENSITIVE (opt-in only)",
    sensitive: true,
  },
  {
    path: ".env.example / package.json",
    kind: "ignored",
    status: "Excluded automatically",
    sensitive: false,
  },
];

export function CliArchitectureBand() {
  const [tab, setTab] = useState<ArchTab>("device");
  const [viewMode, setViewMode] = useState<"wire" | "ram">("wire");

  return (
    <section
      id="architecture"
      aria-labelledby="arch-heading"
      className="border-b border-night-line bg-night text-night-ink"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-mint uppercase">
              Under the Hood
            </p>
            <h2
              id="arch-heading"
              className="title mt-2 text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-night-ink"
            >
              <SplitHeading text="How the binary keeps secrets off the wire." />
            </h2>
            <p className="lede mt-3.5 max-w-[58ch] leading-relaxed text-night-ink-2">
              The Go CLI speaks the exact same wire formats as the browser
              WebCrypto vault in{" "}
              <code className="font-mono text-night-ink">src/lib/vault.ts</code>
              , tested bidirectionally on every commit.
            </p>
          </div>

          <div
            className="inline-flex rounded-xl border border-night-line bg-night-surface p-1"
            role="tablist"
            aria-label="CLI architecture view"
          >
            {(
              [
                ["device", "Device login"],
                ["crypto", "Wire crypto"],
                ["workspace", "Detection & .renv/"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`press rounded-lg px-3.5 py-2 font-mono text-xs transition-colors ${
                  tab === key
                    ? "bg-white font-medium text-ink"
                    : "text-night-ink-2 hover:text-night-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === "device" && (
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {DEVICE_STEPS.map((s) => (
              <div
                key={s.step}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-night-line bg-night-surface p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="tnum font-mono text-xs font-semibold text-mint">
                      STEP {s.step}
                    </span>
                    <KeyRound size={14} className="text-night-ink-2" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-night-ink">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-night-ink-2">
                    {s.detail}
                  </p>
                </div>
                <code className="mt-4 block truncate rounded-md border border-night-line bg-night px-2.5 py-1.5 font-mono text-[11px] text-mint">
                  {s.method}
                </code>
              </div>
            ))}
          </div>
        )}

        {tab === "crypto" && (
          <div className="mt-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-night-line bg-night-surface px-4 py-3">
              <p className="font-mono text-xs text-night-ink-2">
                Verified by{" "}
                <code className="text-night-ink">
                  scripts/test_cli_interop.mjs
                </code>{" "}
                (Node 24 WebCrypto &lt;-&gt; Go 1.24 crypto)
              </p>
              <button
                type="button"
                onClick={() =>
                  setViewMode((v) => (v === "wire" ? "ram" : "wire"))
                }
                className="press inline-flex items-center gap-2 rounded-lg border border-night-line bg-night px-3 py-1.5 font-mono text-xs text-night-ink transition-colors hover:border-mint/50"
              >
                {viewMode === "wire" ? (
                  <>
                    <EyeOff size={13} className="text-mint" />
                    Viewing server &amp; wire state (ciphertext)
                  </>
                ) : (
                  <>
                    <Eye size={13} className="text-mint" />
                    Viewing unlocked device RAM
                  </>
                )}
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-night-line bg-night-surface">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-night-line bg-night font-mono text-[11px] text-night-ink-2 uppercase">
                    <th className="px-4 py-3">Layer</th>
                    <th className="px-4 py-3">Go CLI</th>
                    <th className="px-4 py-3">WebCrypto</th>
                    <th className="px-4 py-3">Wire prefix &amp; cipher</th>
                    <th className="px-4 py-3">
                      {viewMode === "wire"
                        ? "Stored in SQLite / HTTP payload"
                        : "Unwrapped inside device RAM"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-night-line">
                  {WIRE_ROWS.map((row) => (
                    <tr key={row.layer}>
                      <td className="px-4 py-3 font-medium text-night-ink">
                        {row.layer}
                      </td>
                      <td className="px-4 py-3 font-mono text-night-ink-2">
                        {row.goFn}
                      </td>
                      <td className="px-4 py-3 font-mono text-night-ink-2">
                        {row.tsFn}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-mint">{row.format}</div>
                        <div className="mt-0.5 text-[11px] text-night-ink-2/80">
                          {row.algo}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-night-ink">
                        {viewMode === "wire" ? row.wireView : row.ramView}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "workspace" && (
          <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="min-w-0 rounded-xl border border-night-line bg-night-surface p-5">
              <div className="flex items-center gap-2 font-mono text-xs text-night-ink">
                <FileCode2 size={15} className="text-mint" />
                <span>renv init candidate detection (internal/detect)</span>
              </div>
              <div className="mt-4 divide-y divide-night-line rounded-lg border border-night-line bg-night">
                {DETECTION_CANDIDATES.map((item) => (
                  <div
                    key={item.path}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 font-mono text-xs"
                  >
                    <span className="text-night-ink">{item.path}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] ${
                        item.sensitive
                          ? "text-amber-300"
                          : item.kind === "ignored"
                          ? "text-night-ink-2/60"
                          : "text-mint"
                      }`}
                    >
                      {item.sensitive && <ShieldAlert size={12} />}
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-night-line bg-night-surface p-5">
              <p className="font-mono text-xs text-night-ink">
                .renv/config.json (commit-safe workspace binding)
              </p>
              <pre className="mt-4 overflow-x-auto rounded-lg border border-night-line bg-night p-4 font-mono text-xs leading-relaxed text-night-ink-2">
{`{
  "repository": "acme/backend",
  "branch": "main",
  "environment": "development",
  "files": [".env", "docker-compose.yml"],
  "note": "Workspace binding for renv. No secret values are stored in this folder."
}`}
              </pre>
              <p className="mt-3 text-xs leading-relaxed text-night-ink-2">
                Secret values and session tokens never enter{" "}
                <code className="font-mono text-night-ink">.renv/</code>. Device
                Bearer tokens live separately in{" "}
                <code className="font-mono text-night-ink">
                  ~/.config/renv/credentials.json
                </code>{" "}
                (file mode 0600).
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
