"use client";

import { GitBranch, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "./SplitHeading";
import { SpotlightCard } from "./fx/SpotlightCard";

type EnvName = "development" | "staging" | "production";

interface Cell {
  count: number;
  host: string;
  rule: string;
  sample: string[];
}

const ENVS: EnvName[] = ["development", "staging", "production"];

const MATRIX: Record<string, Partial<Record<EnvName, Cell>>> = {
  main: {
    development: {
      count: 12,
      host: "db.dev.internal",
      rule: "Direct push allowed",
      sample: ["DATABASE_URL=postgres://...@db.dev.internal:5432/app", "PORT=3000"],
    },
    staging: {
      count: 12,
      host: "db.staging.internal",
      rule: "Requires 1 reviewer",
      sample: ["DATABASE_URL=postgres://...@db.staging.internal:5432/app", "PORT=3000"],
    },
    production: {
      count: 12,
      host: "db.prod.internal",
      rule: "Protected: PR + key grant required",
      sample: ["DATABASE_URL=enc:v1$4mN6... (masked)", "PORT=443"],
    },
  },
  development: {
    development: {
      count: 14,
      host: "db.dev.internal",
      rule: "Direct push allowed",
      sample: ["CHECKOUT_V2=true", "DATABASE_URL=postgres://...@db.dev.internal:5432/app"],
    },
    staging: {
      count: 13,
      host: "db.staging.internal",
      rule: "Requires 1 reviewer",
      sample: ["CHECKOUT_V2=false", "DATABASE_URL=postgres://...@db.staging.internal:5432/app"],
    },
  },
  "feature/payment": {
    development: {
      count: 13,
      host: "db.dev.internal",
      rule: "Branch isolated from production",
      sample: ["PAYMENT_WEBHOOK_SECRET=enc:v1$8rK2...", "PORT=3000"],
    },
  },
};

const POINTS = [
  {
    title: "Branch is the history line",
    body: "Feature work gets its own configuration branch, so staging experiments never touch production values.",
  },
  {
    title: "Environment is the deploy target",
    body: "Each branch carries development, staging, and production sets switched in the CLI or web UI.",
  },
  {
    title: "Guardrails where they matter",
    body: "Feature branches cannot open a production cell, and main can require pull request approval to update it.",
  },
];

export function Environments() {
  const [selected, setSelected] = useState<{ branch: string; env: EnvName }>({
    branch: "main",
    env: "production",
  });

  const cell = MATRIX[selected.branch]?.[selected.env];

  return (
    <section
      id="environments"
      aria-labelledby="environments-heading"
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="environments-heading"
            className="title text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
          >
            <SplitHeading text="Branches x environments, without the mix-ups." />
          </h2>
          <p className="lede mx-auto mt-4 max-w-[56ch] leading-relaxed text-ink-2">
            Development values and production values are separate configurations
            inside one repository. Pick any cell in the matrix to inspect its
            host, guardrails, and variable count.
          </p>
        </div>

        {/* Full-width interactive Matrix Command Deck */}
        <div className="bezel-frame mt-12 rounded-2xl border border-line-strong/60 p-2 sm:p-2.5">
          <SpotlightCard className="rounded-xl border border-line bg-surface p-4 sm:p-6">
            <div className="grid gap-6 lg:grid-cols-[1.25fr_0.9fr] lg:items-stretch">
              <div className="overflow-x-auto">
                <p className="mb-3 font-mono text-xs text-ink-3">
                  acme/backend / configuration matrix (illustrative)
                </p>
                <table className="w-full min-w-[420px] border-separate border-spacing-1.5">
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="px-2 text-left text-[11px] font-medium tracking-wide text-ink-3 uppercase"
                      >
                        Branch \ Env
                      </th>
                      {ENVS.map((env) => (
                        <th
                          key={env}
                          scope="col"
                          className="px-2 text-center text-[11px] font-medium tracking-wide text-ink-3 uppercase"
                        >
                          {env}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(MATRIX).map(([branch, cells]) => (
                      <tr key={branch}>
                        <th
                          scope="row"
                          className="px-2 text-left font-mono text-[0.8125rem] font-medium whitespace-nowrap text-ink"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <GitBranch size={13} className="text-ink-3" />
                            {branch}
                            {branch === "main" && (
                              <Lock
                                size={11}
                                className="text-ink-3"
                                aria-label="Protected branch"
                              />
                            )}
                          </span>
                        </th>
                        {ENVS.map((env) => {
                          const c = cells[env];
                          const active =
                            selected.branch === branch && selected.env === env;
                          if (!c) {
                            return (
                              <td key={env}>
                                <span
                                  className="flex h-14 items-center justify-center rounded-lg border border-dashed border-line bg-canvas/50 text-ink-3"
                                  title={`No ${env} configuration on ${branch}`}
                                >
                                  <Lock size={13} />
                                </span>
                              </td>
                            );
                          }
                          return (
                            <td key={env}>
                              <button
                                type="button"
                                onClick={() => setSelected({ branch, env })}
                                aria-pressed={active}
                                aria-label={`${branch}, ${env}: ${c.count} variables`}
                                className={`press flex h-14 w-full flex-col items-center justify-center rounded-lg border transition-colors ${
                                  active
                                    ? "border-ink bg-ink text-white"
                                    : "border-line bg-surface text-ink-2 hover:border-ink/40 hover:text-ink"
                                }`}
                              >
                                <span className="tnum text-sm leading-tight font-semibold">
                                  {c.count}
                                </span>
                                <span className="text-[10px] leading-tight font-medium tracking-wide uppercase">
                                  variables
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Inspector Drawer */}
              {cell && (
                <div
                  aria-live="polite"
                  className="flex flex-col justify-between rounded-xl border border-line bg-canvas p-4 sm:p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-ink">
                        {selected.branch}/{selected.env}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-ink-2">
                        {selected.env === "production" ? (
                          <Lock size={10} className="text-pine" />
                        ) : (
                          <ShieldCheck size={10} className="text-pine" />
                        )}
                        {cell.rule}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xs text-ink-3">
                      DATABASE_URL target: {cell.host}
                    </p>
                    <div className="mt-4 space-y-1.5 rounded-lg border border-line bg-surface p-3 font-mono text-xs text-ink-2">
                      {cell.sample.map((line) => (
                        <p key={line} className="truncate">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                  <p className="mt-4 text-[11px] text-ink-3">
                    Locked dashed cells cannot be opened or pushed to by accident.
                  </p>
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>

        {/* 3-column architectural notes */}
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {POINTS.map((point) => (
            <div key={point.title} className="border-t border-line pt-5">
              <h3 className="font-medium text-ink">{point.title}</h3>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">
                {point.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
