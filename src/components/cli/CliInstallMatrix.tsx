"use client";

import { Download, ShieldCheck, TerminalSquare, Wrench } from "lucide-react";
import { SplitHeading } from "@/components/SplitHeading";
import { CLI_ENV_VARS, PLATFORM_TARGETS } from "./cli-data";

const INSTALL_CHANNELS = [
  {
    icon: TerminalSquare,
    title: "macOS & Linux",
    target: "~/.local/bin/renv",
    summary:
      "Downloads the matching darwin/linux archive, checks SHA-256 with sha256sum or shasum -a 256, and installs with mode 0755.",
    command:
      "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh",
  },
  {
    icon: Download,
    title: "Windows PowerShell",
    target: "%LOCALAPPDATA%\\Programs\\Renv\\renv.exe",
    summary:
      "Fetches amd64 or arm64 binaries, validates Get-FileHash against the published .sha256 sidecar, and appends the folder to User PATH.",
    command:
      "irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex",
  },
  {
    icon: Wrench,
    title: "Build from source",
    target: "cli/bin/renv",
    summary:
      "Zero external Go modules. Compiles offline with the Go 1.24 standard library alone, or cross-compiles all 6 targets via make build-all.",
    command: "cd cli && go vet ./... && go test ./... && make build",
  },
];

export function CliInstallMatrix() {
  return (
    <section
      id="install"
      aria-labelledby="install-heading"
      className="border-b border-line bg-canvas"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-pine uppercase">
            Distribution & Verification
          </p>
          <h2
            id="install-heading"
            className="title mt-2 text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
          >
            <SplitHeading text="Static binaries for six platforms." />
          </h2>
          <p className="lede mt-3.5 max-w-[58ch] leading-relaxed text-ink-2">
            Every release compiles with{" "}
            <code className="font-mono text-[0.9rem] text-ink">
              CGO_ENABLED=0
            </code>{" "}
            and no third-party Go dependencies, paired with a SHA-256 checksum
            sidecar verified automatically by the installers.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {INSTALL_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <div
                key={channel.title}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-line bg-surface p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
                      <Icon size={16} />
                    </span>
                    <span className="font-mono text-[11px] text-pine">
                      {channel.target}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink">
                    {channel.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                    {channel.summary}
                  </p>
                </div>
                <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink">
                  {channel.command}
                </pre>
              </div>
            );
          })}
        </div>

        <div className="mt-10 overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Published GitHub Release artifacts
              </h3>
              <p className="text-xs text-ink-3">
                Built via <code className="font-mono">cli/Makefile</code> on
                tagged releases
              </p>
            </div>
            <a
              href="https://github.com/kingjethro999/renv/releases"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-mono text-xs text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ShieldCheck size={14} className="text-pine" />
              All release assets
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas font-mono text-[11px] font-medium tracking-[0.06em] text-ink-3 uppercase">
                  <th className="px-5 py-3">OS</th>
                  <th className="px-5 py-3">Architecture</th>
                  <th className="px-5 py-3">Binary asset</th>
                  <th className="px-5 py-3">Checksum sidecar</th>
                  <th className="px-5 py-3">Build</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {PLATFORM_TARGETS.map((row) => (
                  <tr
                    key={row.binary}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3 font-medium text-ink">{row.os}</td>
                    <td className="px-5 py-3 font-mono text-xs text-ink-2">
                      {row.arch}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-ink">
                      {row.binary}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-pine">
                      {row.checksum}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-ink-3">
                      {row.build}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-10">
          <h3 className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">
            Environment variable overrides
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CLI_ENV_VARS.map((v) => (
              <div
                key={v.name}
                className="min-w-0 rounded-xl border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono text-xs font-semibold text-ink">
                    {v.name}
                  </code>
                  <span className="rounded bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-3">
                    {v.defaultVal}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-2">
                  {v.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
