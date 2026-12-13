"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CopyCommand } from "./CopyCommand";
import { SplitHeading } from "./SplitHeading";
import { DecryptedText } from "./fx/DecryptedText";

const INSTALLERS = {
  sh: {
    label: "install.sh",
    command:
      "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh",
    note: "macOS and Linux, installs to ~/.local/bin and verifies the release checksum",
  },
  ps1: {
    label: "install.ps1",
    command:
      "irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex",
    note: "Windows PowerShell, installs under %LOCALAPPDATA%\\Programs\\Renv and updates PATH",
  },
} as const;

type InstallerKey = keyof typeof INSTALLERS;

const COMMAND_SPECS: {
  id: string;
  cmd: string;
  out: string[];
}[] = [
  {
    id: "login",
    cmd: "renv login",
    out: [
      "Opened browser device verification (code: RENV-492A)",
      "Enrolled device keypair; vault unlocked locally",
    ],
  },
  {
    id: "init",
    cmd: "renv init",
    out: [
      "Detected .env, config/database.yaml, docker-compose.yml (3 files)",
      "Bound workspace to acme/backend (main / development)",
    ],
  },
  {
    id: "clone",
    cmd: "renv clone acme/backend",
    out: [
      "Fetched wrapped repository key for this device",
      "Created .renv/config.json (0 secrets written yet)",
    ],
  },
  {
    id: "pull",
    cmd: "renv pull",
    out: [
      "acme/backend · main · production",
      "12 variables decrypted on this device",
    ],
  },
  {
    id: "push",
    cmd: 'renv push -m "rotate db credentials"',
    out: [
      "Encrypted 3 changed variables with AES-256-GCM",
      "Committed c8f3a19 on main / staging",
    ],
  },
  {
    id: "diff",
    cmd: "renv diff",
    out: [
      "~ DATABASE_URL changed (staging)",
      "JWT_SECRET hidden: no production decrypt grant on this device",
    ],
  },
  {
    id: "log",
    cmd: "renv log",
    out: [
      "c8f3a19  maya@acme  2h ago  Rotate database credentials",
      "9b2d104  you@acme   5h ago  Add flags for the new checkout",
    ],
  },
  {
    id: "rollback",
    cmd: "renv rollback 9b2d104",
    out: [
      "Restored encrypted snapshot from 9b2d104",
      "Published new append-only commit d4e9b02",
    ],
  },
  {
    id: "branch",
    cmd: "renv branch create feature/payment",
    out: [
      "Created branch feature/payment from snapshot of main",
      "Production cell locked by repository protection rule",
    ],
  },
  {
    id: "env switch",
    cmd: "renv env switch staging",
    out: [
      "Updated .renv/config.json target to staging",
      "Run `renv pull` or `renv run` to load staging values",
    ],
  },
  {
    id: "run",
    cmd: "renv run -- npm run dev",
    out: [
      "Injected 12 decrypted variables into child process memory",
      "Ready on http://localhost:3000 (no plaintext written to disk)",
    ],
  },
  {
    id: "whoami",
    cmd: "renv whoami",
    out: [
      "Signed in as you@acme.com · ECDH P-256 identity active",
      "3 repositories accessible across 1 organization",
    ],
  },
];

export function Cli() {
  const [installer, setInstaller] = useState<InstallerKey>("sh");
  const [selectedCmd, setSelectedCmd] = useState("init");
  const active = INSTALLERS[installer];
  const currentSpec =
    COMMAND_SPECS.find((c) => c.id === selectedCmd) ?? COMMAND_SPECS[1]!;

  return (
    <section
      id="cli"
      aria-labelledby="cli-heading"
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <h2
          id="cli-heading"
          className="title text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
        >
          <SplitHeading text="One CLI. Every machine in sync." />
        </h2>
        <p className="lede mt-4 max-w-[60ch] leading-relaxed text-ink-2">
          The <code className="font-mono text-[0.9375rem] text-ink">renv</code>{" "}
          command binds a project, syncs encrypted configuration, and injects
          values into running processes without writing plaintext files.
        </p>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.18fr]">
          <div className="flex h-full flex-col justify-between rounded-xl border border-line bg-canvas p-5 sm:p-6">
            <div>
              <div
                className="inline-flex rounded-lg border border-line bg-surface p-0.5"
                role="tablist"
                aria-label="Installer"
              >
                {(Object.keys(INSTALLERS) as InstallerKey[]).map((key) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={installer === key}
                    onClick={() => setInstaller(key)}
                    className={`press rounded-md px-3.5 py-1.5 font-mono text-[0.8125rem] font-medium transition-colors ${
                      installer === key
                        ? "bg-ink text-white"
                        : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    {INSTALLERS[key].label}
                  </button>
                ))}
              </div>
              <CopyCommand
                key={installer}
                command={active.command}
                className="mt-5"
              />
              <p className="mt-3.5 text-[0.875rem] leading-relaxed text-ink-2">
                {active.note}. Binaries are published on GitHub Releases and can
                be verified before they run.
              </p>
            </div>

            <ul className="mt-6 space-y-2 border-t border-line pt-4 font-mono text-[0.8125rem] text-ink-2">
              <li>
                <span className="text-ink-3">$ </span>renv login
                <span className="text-ink-3"> (enroll this device)</span>
              </li>
              <li>
                <span className="text-ink-3">$ </span>renv env switch staging
                <span className="text-ink-3"> (change target, keep history)</span>
              </li>
              <li>
                <span className="text-ink-3">$ </span>renv rollback 9b2d104
                <span className="text-ink-3"> (restore as a new commit)</span>
              </li>
            </ul>
          </div>

          <div className="bezel-frame-dark rounded-2xl border border-night-line p-2">
            <div className="flex h-full flex-col overflow-hidden rounded-xl border border-night-line bg-night">
              <div className="flex h-10 items-center gap-2.5 border-b border-night-line px-4">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-night-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-night-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-mint" />
                </span>
                <span className="font-mono text-xs text-night-ink-2">
                  ~/projects/backend
                </span>
                <span className="ml-auto rounded border border-night-line px-1.5 py-0.5 font-mono text-[11px] text-night-ink-2">
                  .renv bound
                </span>
              </div>

              <div className="flex-1 space-y-4 px-4 py-5 font-mono text-[0.8125rem] leading-relaxed">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSpec.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-2.5"
                  >
                    <p>
                      <span className="text-mint">$ </span>
                      <span className="text-night-ink">{currentSpec.cmd}</span>
                    </p>
                    {currentSpec.out.map((line, i) => (
                      <p key={i} className="pl-4 text-night-ink-2">
                        <span aria-hidden="true" className="text-mint/70">
                          -&gt;{" "}
                        </span>
                        <DecryptedText
                          text={line}
                          trigger="mount"
                          durationMs={320 + i * 90}
                        />
                      </p>
                    ))}
                  </motion.div>
                </AnimatePresence>

                <div className="border-t border-night-line pt-4 text-xs text-night-ink-2/80">
                  Illustrative terminal session. Click any command below to
                  preview its output.
                </div>
              </div>
            </div>
          </div>
        </div>

        <ul
          className="mt-8 flex flex-wrap gap-2"
          aria-label="Interactive renv commands"
        >
          {COMMAND_SPECS.map((spec) => {
            const isSelected = spec.id === selectedCmd;
            return (
              <li key={spec.id}>
                <button
                  type="button"
                  onClick={() => setSelectedCmd(spec.id)}
                  aria-pressed={isSelected}
                  className={`press rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                    isSelected
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-canvas text-ink-2 hover:border-ink hover:text-ink"
                  }`}
                >
                  renv {spec.id}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-sm text-ink-2">
            Need every flag, static binary checksum, or wire-format detail?
          </p>
          <Link
            href="/cli"
            className="press inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink"
          >
            Explore full CLI reference
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
