"use client";

import { useState } from "react";
import { CopyCommand } from "./CopyCommand";
import { Reveal } from "./Reveal";

const INSTALLERS = {
  sh: {
    label: "install.sh",
    command:
      "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh",
    note: "macOS and Linux · installs to ~/.local/bin · verifies the release checksum",
  },
  ps1: {
    label: "install.ps1",
    command:
      "irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex",
    note: "Windows PowerShell · installs under %LOCALAPPDATA%\\Programs\\Renv and updates PATH",
  },
} as const;

type InstallerKey = keyof typeof INSTALLERS;

const SESSION: { cmd: string; out: string }[] = [
  { cmd: "renv init", out: "Detected .env, config/database.yaml, docker-compose.yml — 3 files selected" },
  { cmd: "renv pull", out: "acme/backend · main · production — 12 variables decrypted on this device" },
  { cmd: "renv diff", out: "DATABASE_URL changed · value hidden: no production decrypt grant on this device" },
  { cmd: "renv run -- npm run dev", out: "injected 12 variables into the process · ready on http://localhost:3000" },
];

const COMMANDS = [
  "login",
  "init",
  "clone",
  "pull",
  "push",
  "diff",
  "log",
  "rollback",
  "branch",
  "env switch",
  "run",
  "whoami",
];

export function Cli() {
  const [installer, setInstaller] = useState<InstallerKey>("sh");
  const active = INSTALLERS[installer];

  return (
    <section
      id="cli"
      aria-labelledby="cli-heading"
      className="border-b border-night-line bg-night text-night-ink"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <Reveal>
          <h2
            id="cli-heading"
            className="title text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold"
          >
            One CLI. Every machine in sync.
          </h2>
          <p className="lede mt-5 max-w-[60ch] text-[1.0625rem] leading-relaxed text-night-ink-2">
            The <code className="font-mono text-night-ink">renv</code> command
            binds a project, syncs encrypted configuration, and injects values
            into running processes — no plaintext files, no chat threads.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.15fr]">
          <Reveal>
            <div className="h-full rounded-[20px] border border-night-line bg-night-surface p-6">
              <div
                className="inline-flex rounded-full bg-night-surface-2 p-1"
                role="tablist"
                aria-label="Installer"
              >
                {(Object.keys(INSTALLERS) as InstallerKey[]).map((key) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={installer === key}
                    onClick={() => setInstaller(key)}
                    className={`press rounded-full px-4 py-2 font-mono text-[0.875rem] font-medium transition-all ${
                      installer === key
                        ? "bg-night-ink text-night shadow-card"
                        : "text-night-ink-2 hover:text-night-ink"
                    }`}
                  >
                    {INSTALLERS[key].label}
                  </button>
                ))}
              </div>
              <CopyCommand key={installer} command={active.command} dark className="mt-6" />
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-night-ink-2">
                {active.note}. Binaries are published on GitHub Releases and
                can be verified before they ever run.
              </p>
              <ul className="mt-6 space-y-2.5 border-t border-night-line pt-5 font-mono text-[0.8125rem] text-night-ink-2">
                <li>
                  <span className="text-mint">$</span> renv login
                  <span className="text-night-ink-2/70"> — enroll this device</span>
                </li>
                <li>
                  <span className="text-mint">$</span> renv env switch staging
                  <span className="text-night-ink-2/70"> — change target, keep history</span>
                </li>
                <li>
                  <span className="text-mint">$</span> renv rollback a1b2c3
                  <span className="text-night-ink-2/70"> — restore as a new commit</span>
                </li>
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="h-full overflow-hidden rounded-[20px] border border-night-line bg-night-surface shadow-pop">
              <div className="flex items-center gap-3 border-b border-night-line bg-night-surface-2/60 px-5 py-3">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-night-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-night-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-mint/70" />
                </span>
                <span className="font-mono text-[0.8125rem] text-night-ink-2">
                  ~/projects/backend
                </span>
                <span className="ml-auto rounded-full bg-night-surface-2 px-2.5 py-1 font-mono text-[0.75rem] text-night-ink-2">
                  .renv bound
                </span>
              </div>
              <div className="space-y-5 px-5 py-6 font-mono text-[0.875rem] leading-relaxed">
                {SESSION.map((line) => (
                  <div key={line.cmd}>
                    <p>
                      <span className="text-mint">$ </span>
                      <span className="text-night-ink">{line.cmd}</span>
                    </p>
                    <p className="mt-1 pl-5 text-night-ink-2">
                      <span aria-hidden="true" className="text-mint/80">→ </span>
                      {line.out}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.05}>
          <ul className="mt-10 flex flex-wrap gap-2" aria-label="renv commands">
            {COMMANDS.map((cmd) => (
              <li
                key={cmd}
                className="rounded-full border border-night-line bg-night-surface px-3.5 py-1.5 font-mono text-[0.8125rem] text-night-ink-2 transition-colors hover:border-mint/50 hover:text-night-ink"
              >
                renv {cmd}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
