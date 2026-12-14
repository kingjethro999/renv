"use client";

import { ArrowRight, Check, Lock, ShieldCheck, Terminal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CopyCommand } from "@/components/CopyCommand";
import { SplitHeading } from "@/components/SplitHeading";
import { CipherParticleField } from "@/components/fx/CipherParticleField";
import { DecryptedText } from "@/components/fx/DecryptedText";
import { MagneticButton } from "@/components/fx/MagneticButton";

const INSTALL_TABS = {
  unix: {
    label: "macOS / Linux",
    command:
      "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh",
    note: "Verifies SHA-256 and installs to ~/.local/bin/renv",
  },
  windows: {
    label: "Windows",
    command:
      "irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex",
    note: "Verifies Get-FileHash and updates user PATH automatically",
  },
  source: {
    label: "Source",
    command:
      "git clone https://github.com/kingjethro999/renv && cd renv/cli && make build",
    note: "Requires Go 1.24+; produces static binary cli/bin/renv with zero dependencies",
  },
} as const;

type InstallTabKey = keyof typeof INSTALL_TABS;

interface SandboxCommit {
  sha: string;
  branch: string;
  env: string;
  message: string;
}

interface TranscriptEntry {
  id: number;
  cmd: string;
  lines: string[];
  tone?: "normal" | "warn";
}

const KNOWN_COMMANDS = [
  "renv login",
  "renv init",
  "renv clone acme/backend",
  "renv diff",
  'renv push -m "rotate key"',
  "renv pull",
  "renv run -- npm run dev",
  "renv branch create feature/pay",
  "renv env switch staging",
  "renv log",
  "renv rollback",
  "renv whoami",
  "clear",
];

const QUICK_PILLS = [
  { label: "renv login", cmd: "renv login" },
  { label: "renv diff", cmd: "renv diff" },
  { label: 'renv push -m "rotate"', cmd: 'renv push -m "rotate stripe key"' },
  { label: "renv run", cmd: "renv run -- npm run dev" },
  { label: "env switch staging", cmd: "renv env switch staging" },
  { label: "branch create", cmd: "renv branch create feature/pay" },
  { label: "renv log", cmd: "renv log" },
  { label: "renv rollback", cmd: "renv rollback" },
];

const INITIAL_HISTORY: TranscriptEntry[] = [
  {
    id: 1,
    cmd: "renv whoami",
    lines: [
      "User:         maya@acme.com",
      "Vault:        configured (unlocks locally with passphrase)",
      "Identity key: ECDH P-256 active",
      "Workspace:    acme/backend (main / development)",
    ],
  },
];

export function CliHero({ version }: { version: string }) {
  const [installTab, setInstallTab] = useState<InstallTabKey>("unix");
  const [branch, setBranch] = useState("main");
  const [env, setEnv] = useState<"development" | "staging" | "production">(
    "development"
  );
  const [branches, setBranches] = useState<Record<string, boolean>>({
    main: true,
    "feature/checkout": false,
  });
  const [commits, setCommits] = useState<SandboxCommit[]>([
    {
      sha: "0eaac3b",
      branch: "main",
      env: "staging",
      message: "rotate webhook secret",
    },
    {
      sha: "2bd7174",
      branch: "main",
      env: "development",
      message: "add postgres pool url",
    },
    {
      sha: "cf23a83",
      branch: "main",
      env: "development",
      message: "initial secrets",
    },
  ]);
  const [entries, setEntries] = useState<TranscriptEntry[]>(INITIAL_HISTORY);
  const [input, setInput] = useState("");
  const [cmdHistory, setCmdHistory] = useState<string[]>([
    "renv whoami",
  ]);
  const [histCursor, setHistCursor] = useState<number>(-1);
  const nextId = useRef(2);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeInstall = INSTALL_TABS[installTab];
  const isProtected = Boolean(branches[branch]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries]);

  const appendEntry = (
    cmd: string,
    lines: string[],
    tone: "normal" | "warn" = "normal"
  ) => {
    const id = nextId.current++;
    setEntries((prev) => [...prev.slice(-16), { id, cmd, lines, tone }]);
  };

  const runSandboxCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setCmdHistory((prev) => [...prev.slice(-24), trimmed]);
    setHistCursor(-1);

    if (trimmed === "clear") {
      setEntries([]);
      return;
    }

    if (trimmed === "help" || trimmed === "renv help" || trimmed === "renv --help") {
      appendEntry(trimmed, [
        "Commands: login, init, clone, pull, diff, push, log, rollback, branch, env, run, whoami, logout",
        "Try: renv env switch staging | renv branch create feature/pay | renv run -- npm run dev",
      ]);
      return;
    }

    if (trimmed === "renv --version" || trimmed === "renv version") {
      appendEntry(trimmed, [`renv ${version}`]);
      return;
    }

    if (trimmed.startsWith("renv login")) {
      appendEntry(trimmed, [
        "Verification code: RENV-7Q2K",
        "Open in your browser to approve: https://renv.dev/app/cli-auth?code=RENV-7Q2K",
        "Signed in as maya@acme.com (~/.config/renv/credentials.json mode 0600)",
      ]);
      return;
    }

    if (trimmed.startsWith("renv init")) {
      appendEntry(trimmed, [
        "Detected: .env, docker-compose.yml (skipped certs/dev.key as SENSITIVE)",
        `Bound workspace to acme/backend (${branch} / ${env})`,
        "Wrote .renv/config.json (0 secrets stored in workspace binding)",
      ]);
      return;
    }

    if (trimmed.startsWith("renv clone")) {
      const slug = trimmed.split(/\s+/)[2] ?? "acme/backend";
      appendEntry(trimmed, [
        `Bound workspace to ${slug} (${branch} / ${env}). Run 'renv pull' or 'renv run'.`,
      ]);
      return;
    }

    if (trimmed === "renv whoami") {
      appendEntry(trimmed, [
        "User:         maya@acme.com",
        "Vault:        configured (unlocks locally with passphrase)",
        "Identity key: ECDH P-256 active",
        `Workspace:    acme/backend (${branch} / ${env})`,
      ]);
      return;
    }

    if (trimmed.startsWith("renv diff")) {
      if (env === "production") {
        appendEntry(
          trimmed,
          [
            "~ DATABASE_URL                 (.env, modified locally; values hidden)",
            "! STRIPE_SECRET_KEY            (production ciphertext locked: read-only grant)",
          ],
          "warn"
        );
      } else {
        appendEntry(trimmed, [
          `~ REDIS_URL                    (.env, ${env} values hidden)`,
          `+ FEATURE_NEW_BILLING          (.env, local only on ${branch})`,
        ]);
      }
      return;
    }

    if (trimmed.startsWith("renv pull")) {
      appendEntry(trimmed, [
        "Wrote .env (12 variables, mode 0600)",
        `acme/backend · ${branch} · ${env}: 12 variables decrypted on this device`,
      ]);
      return;
    }

    if (trimmed.startsWith("renv push")) {
      const msgMatch = /-m\s+"([^"]+)"|-m\s+'([^']+)'/.exec(trimmed);
      const msg = msgMatch?.[1] || msgMatch?.[2] || "update encrypted config";
      const explicitPr = trimmed.includes("--pr");
      if (isProtected || explicitPr) {
        appendEntry(
          trimmed,
          [
            explicitPr
              ? "Opening pull request for encrypted changes..."
              : `Branch "${branch}" is protected; opening a pull request instead.`,
            `Opened PR #49: "${msg}" (${branch} / ${env})`,
          ],
          "warn"
        );
      } else {
        const sha = Math.random().toString(16).slice(2, 9);
        setCommits((prev) => [
          { sha, branch, env, message: msg },
          ...prev.slice(0, 5),
        ]);
        appendEntry(trimmed, [
          `Changes to encrypt and upload (${branch} / ${env}):`,
          "  ~ REDIS_URL (.env)",
          `Encrypted and pushed 1 change(s) -> commit ${sha}`,
        ]);
      }
      return;
    }

    if (trimmed.startsWith("renv run")) {
      const sep = trimmed.indexOf("-- ");
      const childCmd = sep !== -1 ? trimmed.slice(sep + 3) : "npm run dev";
      appendEntry(trimmed, [
        `Injected 12 ${env} variables into child process memory (${childCmd})`,
        "Verified 0 plaintext .env files written to disk",
      ]);
      return;
    }

    if (trimmed.startsWith("renv env switch")) {
      const target = trimmed.split(/\s+/)[3] as
        | "development"
        | "staging"
        | "production"
        | undefined;
      if (
        target === "development" ||
        target === "staging" ||
        target === "production"
      ) {
        setEnv(target);
        appendEntry(trimmed, [
          `Switched workspace environment to ${target} (updated .renv/config.json)`,
        ]);
      } else {
        appendEntry(
          trimmed,
          ["Specify development, staging, or production."],
          "warn"
        );
      }
      return;
    }

    if (trimmed.startsWith("renv env")) {
      appendEntry(
        trimmed,
        (["development", "staging", "production"] as const).map(
          (item) => `${item === env ? "*" : " "} ${item}`
        )
      );
      return;
    }

    if (trimmed.startsWith("renv branch create")) {
      const nextBranch = trimmed.split(/\s+/)[3] ?? "feature/pay";
      const prot = trimmed.includes("--protect");
      setBranches((prev) => ({ ...prev, [nextBranch]: prot }));
      setBranch(nextBranch);
      appendEntry(trimmed, [
        `Created branch ${nextBranch} from main (re-encrypted 12 variables with new AAD)`,
        `Switched workspace branch to ${nextBranch}`,
      ]);
      return;
    }

    if (trimmed.startsWith("renv branch switch")) {
      const target = trimmed.split(/\s+/)[3];
      if (!target || !(target in branches)) {
        appendEntry(
          trimmed,
          [`Branch ${target ?? ""} does not exist. Try 'renv branch list'.`],
          "warn"
        );
      } else {
        setBranch(target);
        appendEntry(trimmed, [`Switched workspace branch to ${target}`]);
      }
      return;
    }

    if (
      trimmed.startsWith("renv branch protect") ||
      trimmed.startsWith("renv branch unprotect")
    ) {
      const parts = trimmed.split(/\s+/);
      const enable = parts[2] === "protect";
      const target = parts[3] ?? branch;
      setBranches((prev) => ({ ...prev, [target]: enable }));
      appendEntry(trimmed, [`Updated ${target} protection: ${String(enable)}`]);
      return;
    }

    if (trimmed.startsWith("renv branch")) {
      appendEntry(
        trimmed,
        Object.entries(branches).map(
          ([bName, prot]) =>
            `${bName === branch ? "*" : " "} ${bName.padEnd(20)} (${
              prot ? "protected" : "direct"
            })`
        )
      );
      return;
    }

    if (trimmed.startsWith("renv log")) {
      appendEntry(
        trimmed,
        commits.map(
          (c) =>
            `${c.sha}  ${`${c.branch}/${c.env}`.padEnd(18)}  maya@acme.com  ${c.message}`
        )
      );
      return;
    }

    if (trimmed.startsWith("renv rollback")) {
      const targetSha = trimmed.split(/\s+/)[2] ?? commits[0]?.sha ?? "0eaac3b";
      const rbSha = Math.random().toString(16).slice(2, 9);
      setCommits((prev) => [
        {
          sha: rbSha,
          branch,
          env,
          message: `Rollback ${targetSha}`,
        },
        ...prev.slice(0, 5),
      ]);
      appendEntry(trimmed, [
        `Published append-only rollback commit ${rbSha} restoring ${targetSha}`,
      ]);
      return;
    }

    appendEntry(
      trimmed,
      [`Unknown sandbox command "${trimmed}". Type 'help' or pick a pill below.`],
      "warn"
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSandboxCommand(input);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx =
        histCursor === -1 ? cmdHistory.length - 1 : Math.max(0, histCursor - 1);
      setHistCursor(nextIdx);
      setInput(cmdHistory[nextIdx] ?? "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histCursor === -1) return;
      if (histCursor >= cmdHistory.length - 1) {
        setHistCursor(-1);
        setInput("");
      } else {
        const nextIdx = histCursor + 1;
        setHistCursor(nextIdx);
        setInput(cmdHistory[nextIdx] ?? "");
      }
    } else if (e.key === "Tab" && input.trim()) {
      const match = KNOWN_COMMANDS.find((c) => c.startsWith(input.trim()));
      if (match) {
        e.preventDefault();
        setInput(match);
      }
    }
  };

  return (
    <section
      aria-labelledby="cli-hero-heading"
      className="relative overflow-hidden border-b border-night-line bg-night text-night-ink"
    >
      <CipherParticleField theme="dark" density={40} className="opacity-55" />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-28 pb-16 sm:px-6 sm:pt-32 sm:pb-24 lg:grid-cols-[1.02fr_1.18fr] lg:gap-12">
        <div className="min-w-0">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-night-line bg-night-surface px-3 py-1 font-mono text-[11px] text-night-ink-2">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            <span>renv v{version}</span>
            <span aria-hidden="true">·</span>
            <span>Go 1.24</span>
            <span aria-hidden="true">·</span>
            <span>CGO_ENABLED=0</span>
            <span aria-hidden="true">·</span>
            <span>0 dependencies</span>
          </div>

          <h1
            id="cli-hero-heading"
            className="display mt-6 text-[clamp(2.5rem,5.4vw,4.1rem)] font-semibold text-night-ink"
          >
            <SplitHeading text="Encrypted config, straight from your shell." />
          </h1>

          <p className="lede mt-5 max-w-[54ch] text-[1.0625rem] leading-relaxed text-night-ink-2">
            Sync encrypted configuration across machines, compare diffs without
            leaking production values, and inject secrets into child process RAM
            with zero <code className="font-mono text-night-ink">.env</code>{" "}
            files written to disk.
          </p>

          <div className="mt-8 rounded-xl border border-night-line bg-night-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex rounded-lg border border-night-line bg-night p-0.5"
                role="tablist"
                aria-label="Installer platform"
              >
                {(Object.keys(INSTALL_TABS) as InstallTabKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={installTab === key}
                    onClick={() => setInstallTab(key)}
                    className={`press rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                      installTab === key
                        ? "bg-white text-ink"
                        : "text-night-ink-2 hover:text-night-ink"
                    }`}
                  >
                    {INSTALL_TABS[key].label}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-mint">
                <ShieldCheck size={13} />
                SHA-256 verified
              </span>
            </div>

            <CopyCommand
              key={installTab}
              dark
              command={activeInstall.command}
              className="mt-3"
            />
            <p className="mt-2.5 font-mono text-[11px] text-night-ink-2">
              {activeInstall.note}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <MagneticButton>
              <Link
                href="/app/cli-auth"
                className="press inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-90"
              >
                Authorize a device
                <ArrowRight size={15} />
              </Link>
            </MagneticButton>
            <a
              href="#commands"
              className="press inline-flex items-center rounded-full border border-night-line bg-night-surface px-4 py-2.5 text-sm font-medium text-night-ink transition-colors hover:border-night-ink-2"
            >
              Command reference
            </a>
            <a
              href="https://github.com/kingjethro999/renv/releases/latest"
              target="_blank"
              rel="noreferrer"
              className="px-2 py-2 text-sm text-night-ink-2 transition-colors hover:text-night-ink"
            >
              GitHub Releases
            </a>
          </div>
        </div>

        <div className="min-w-0">
          <div className="bezel-frame-dark rounded-2xl border border-night-line p-2">
            <div className="overflow-hidden rounded-xl border border-night-line bg-night">
              <div className="flex flex-wrap items-center gap-2 border-b border-night-line px-4 py-2.5">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-night-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-night-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-mint" />
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-night-ink-2">
                  <Terminal size={12} className="text-mint" />
                  ~/projects/backend
                </span>
                <div className="ml-auto flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-night-line bg-night-surface px-2 py-0.5 font-mono text-[11px] text-night-ink">
                    {branch} / {env}
                  </span>
                  {isProtected ? (
                    <span className="inline-flex items-center gap-1 rounded border border-mint/30 bg-mint/10 px-2 py-0.5 font-mono text-[11px] text-mint">
                      <Lock size={10} />
                      protected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded border border-night-line px-2 py-0.5 font-mono text-[11px] text-night-ink-2">
                      <Check size={10} className="text-mint" />
                      direct push
                    </span>
                  )}
                </div>
              </div>

              <div
                ref={scrollRef}
                className="h-[310px] space-y-3 overflow-y-auto px-4 py-4 font-mono text-[0.78rem] leading-relaxed sm:h-[340px]"
              >
                {entries.length === 0 ? (
                  <p className="text-night-ink-2">
                    Sandbox cleared. Type a command or select a quick action
                    below.
                  </p>
                ) : (
                  entries.map((entry, idx) => {
                    const isLatest = idx === entries.length - 1;
                    return (
                      <div key={entry.id} className="space-y-1">
                        <p>
                          <span className="text-mint">$ </span>
                          <span className="text-night-ink">{entry.cmd}</span>
                        </p>
                        {entry.lines.map((line, i) => (
                          <p
                            key={i}
                            className={`pl-3 whitespace-pre-wrap ${
                              entry.tone === "warn"
                                ? "text-amber-300"
                                : "text-night-ink-2"
                            }`}
                          >
                            {isLatest ? (
                              <DecryptedText
                                text={line}
                                trigger="mount"
                                durationMs={260 + i * 70}
                              />
                            ) : (
                              line
                            )}
                          </p>
                        ))}
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-night-line bg-night-surface px-4 py-2.5 font-mono text-[0.8125rem]"
              >
                <span className="text-mint" aria-hidden="true">
                  $
                </span>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Try `renv env switch staging` or `help`..."
                  aria-label="Interactive CLI sandbox prompt"
                  spellCheck={false}
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent text-night-ink caret-mint placeholder:text-night-ink-2/50 focus:outline-none"
                />
                <button
                  type="submit"
                  className="press rounded border border-night-line px-2.5 py-1 text-[11px] text-night-ink-2 transition-colors hover:border-night-ink-2 hover:text-night-ink"
                >
                  Run
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-night-line px-3 py-2.5">
                {QUICK_PILLS.map((pill) => (
                  <button
                    key={pill.label}
                    type="button"
                    onClick={() => runSandboxCommand(pill.cmd)}
                    className="press rounded-md border border-night-line bg-night-surface px-2 py-1 font-mono text-[11px] text-night-ink-2 transition-colors hover:border-mint/50 hover:text-night-ink"
                  >
                    {pill.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => runSandboxCommand("clear")}
                  className="press ml-auto rounded-md border border-night-line px-2 py-1 font-mono text-[11px] text-night-ink-2 transition-colors hover:text-night-ink"
                >
                  clear
                </button>
              </div>
            </div>
          </div>
          <p className="mt-3 flex items-center justify-between px-1 font-mono text-[11px] text-night-ink-2">
            <span>
              Interactive stateful sandbox: try branch, env, diff, push,
              rollback
            </span>
            <span>Tab to autocomplete · Up/Down for history</span>
          </p>
        </div>
      </div>
    </section>
  );
}
