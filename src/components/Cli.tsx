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
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          <h2
            id="cli-heading"
            className="title text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink"
          >
            One CLI. Every machine in sync.
          </h2>
          <p className="lede mt-4 max-w-[60ch] leading-relaxed text-ink-2">
            The <code className="font-mono text-[0.9375rem] text-ink">renv</code>{" "}
            command binds a project, syncs encrypted configuration, and
            injects values into running processes — no plaintext files, no
            chat threads.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.15fr]">
          <Reveal>
            <div className="h-full rounded-lg border border-line bg-surface p-5">
              <div
                className="inline-flex rounded-md border border-line p-0.5"
                role="tablist"
                aria-label="Installer"
              >
                {(Object.keys(INSTALLERS) as InstallerKey[]).map((key) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={installer === key}
                    onClick={() => setInstaller(key)}
                    className={`press rounded px-3.5 py-1.5 font-mono text-[0.8125rem] font-medium transition-colors ${
                      installer === key
                        ? "bg-ink text-white"
                        : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    {INSTALLERS[key].label}
                  </button>
                ))}
              </div>
              <CopyCommand key={installer} command={active.command} className="mt-5" />
              <p className="mt-3.5 text-[0.875rem] leading-relaxed text-ink-2">
                {active.note}. Binaries are published on GitHub Releases and
                can be verified before they ever run.
              </p>
              <ul className="mt-5 space-y-2 border-t border-line pt-4 font-mono text-[0.8125rem] text-ink-2">
                <li>
                  <span className="text-ink-3">$ </span>renv login
                  <span className="text-ink-3"> — enroll this device</span>
                </li>
                <li>
                  <span className="text-ink-3">$ </span>renv env switch staging
                  <span className="text-ink-3"> — change target, keep history</span>
                </li>
                <li>
                  <span className="text-ink-3">$ </span>renv rollback a1b2c3
                  <span className="text-ink-3"> — restore as a new commit</span>
                </li>
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.06}>
            <div className="h-full overflow-hidden rounded-lg border border-night-line bg-night">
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
              <div className="space-y-4 px-4 py-5 font-mono text-[0.8125rem] leading-relaxed">
                {SESSION.map((line) => (
                  <div key={line.cmd}>
                    <p>
                      <span className="text-mint">$ </span>
                      <span className="text-night-ink">{line.cmd}</span>
                    </p>
                    <p className="mt-0.5 pl-5 text-night-ink-2">
                      <span aria-hidden="true" className="text-mint/70">→ </span>
                      {line.out}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.05}>
          <ul className="mt-8 flex flex-wrap gap-1.5" aria-label="renv commands">
            {COMMANDS.map((cmd) => (
              <li
                key={cmd}
                className="rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-[0.75rem] text-ink-2 transition-colors hover:border-ink hover:text-ink"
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
