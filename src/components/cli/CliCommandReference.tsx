"use client";

import { Search, Shield } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyCommand } from "@/components/CopyCommand";
import { SplitHeading } from "@/components/SplitHeading";
import {
  CLI_CATEGORIES,
  CLI_COMMANDS,
  type CliCategory,
} from "./cli-data";

export function CliCommandReference() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | CliCategory>("All");
  const [activeId, setActiveId] = useState<string>(CLI_COMMANDS[0]!.id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CLI_COMMANDS.filter((cmd) => {
      if (category !== "All" && cmd.category !== category) return false;
      if (!q) return true;
      const flagText = cmd.flags
        .map((f) => `${f.flag} ${f.description}`)
        .join(" ")
        .toLowerCase();
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.summary.toLowerCase().includes(q) ||
        cmd.usage.toLowerCase().includes(q) ||
        flagText.includes(q)
      );
    });
  }, [category, query]);

  const jumpTo = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(`cmd-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="commands"
      aria-labelledby="commands-heading"
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-pine uppercase">
              Reference Manual
            </p>
            <h2
              id="commands-heading"
              className="title mt-2 text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
            >
              <SplitHeading text="Complete command reference." />
            </h2>
            <p className="lede mt-3.5 max-w-[56ch] leading-relaxed text-ink-2">
              Every subcommand, flag, and security boundary exposed by{" "}
              <code className="font-mono text-[0.9rem] text-ink">
                cli/cmd/renv/main.go
              </code>
              .
            </p>
          </div>
          <span className="tnum rounded-lg border border-line bg-canvas px-3 py-1.5 font-mono text-xs text-ink-2">
            {filtered.length} of {CLI_COMMANDS.length} commands
          </span>
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-xl border border-line bg-canvas p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative flex min-w-0 flex-1 items-center">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 text-ink-3"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter commands, flags, or descriptions..."
              aria-label="Filter CLI commands"
              className="w-full rounded-lg border border-line bg-surface py-2 pr-3 pl-9 font-mono text-xs text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
            />
          </label>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter by command category"
          >
            {(["All", ...CLI_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`press rounded-lg px-2.5 py-1.5 font-mono text-xs transition-colors ${
                  category === cat
                    ? "bg-ink text-white"
                    : "border border-line bg-surface text-ink-2 hover:text-ink"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:sticky lg:top-20 lg:block">
            <p className="px-2.5 font-mono text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">
              Commands
            </p>
            <nav aria-label="CLI command list" className="mt-2 space-y-0.5">
              {filtered.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => jumpTo(cmd.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left font-mono text-xs transition-colors ${
                    activeId === cmd.id
                      ? "bg-surface-2 font-medium text-ink"
                      : "text-ink-2 hover:bg-canvas hover:text-ink"
                  }`}
                >
                  <span>{cmd.name}</span>
                  <span className="text-[10px] text-ink-3">
                    {cmd.category === "Branches & Envs"
                      ? "branch"
                      : cmd.category.toLowerCase()}
                  </span>
                </button>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 space-y-5">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-line bg-canvas p-8 text-center">
                <p className="text-sm font-medium text-ink">
                  No commands match &ldquo;{query}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                  }}
                  className="press mt-3 rounded-lg border border-line bg-surface px-3.5 py-1.5 font-mono text-xs text-ink-2 hover:text-ink"
                >
                  Reset filter
                </button>
              </div>
            ) : (
              filtered.map((cmd) => (
                <article
                  key={cmd.id}
                  id={`cmd-${cmd.id}`}
                  onMouseEnter={() => setActiveId(cmd.id)}
                  className="scroll-mt-24 rounded-xl border border-line bg-canvas p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-mono text-base font-semibold text-ink">
                        {cmd.name}
                      </h3>
                      <span className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-2">
                        {cmd.category}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-ink-2">
                    {cmd.summary}
                  </p>

                  <div className="mt-4 rounded-lg border border-line bg-surface px-3.5 py-2.5 font-mono text-xs text-ink">
                    <span className="text-ink-3 select-none">usage: </span>
                    {cmd.usage}
                  </div>

                  {cmd.flags.length > 0 && (
                    <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
                      <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-line bg-canvas font-mono text-[11px] text-ink-3 uppercase">
                            <th className="px-3.5 py-2">Flag</th>
                            <th className="px-3.5 py-2">Default</th>
                            <th className="px-3.5 py-2">Behavior</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {cmd.flags.map((f) => (
                            <tr key={f.flag}>
                              <td className="px-3.5 py-2 font-mono font-medium text-ink">
                                {f.flag}
                              </td>
                              <td className="px-3.5 py-2 font-mono text-ink-3">
                                {f.defaultVal}
                              </td>
                              <td className="px-3.5 py-2 text-ink-2">
                                {f.description}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    <div className="min-w-0">
                      <p className="mb-1.5 font-mono text-[11px] text-ink-3 uppercase">
                        Example
                      </p>
                      <CopyCommand command={cmd.example} />
                    </div>

                    <div className="min-w-0">
                      <p className="mb-1.5 font-mono text-[11px] text-ink-3 uppercase">
                        Output
                      </p>
                      <div className="overflow-x-auto rounded-md border border-night-line bg-night px-3.5 py-2.5 font-mono text-[0.75rem] leading-relaxed text-night-ink-2">
                        {cmd.sampleOutput.map((line, i) => (
                          <div key={i} className="whitespace-pre">
                            {line}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-pine/20 bg-pine-soft px-3.5 py-2.5 text-xs leading-relaxed text-pine-strong">
                    <Shield size={14} className="mt-0.5 shrink-0 text-pine" />
                    <span>{cmd.securityNote}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
