"use client";

import { GitBranch, Layers, Lock, MousePointerClick } from "lucide-react";
import { useState } from "react";
import { Reveal } from "./Reveal";

type EnvName = "development" | "staging" | "production";

interface Cell {
  count: number;
  host: string;
}

const ENVS: EnvName[] = ["development", "staging", "production"];

const MATRIX: Record<string, Partial<Record<EnvName, Cell>>> = {
  main: {
    development: { count: 12, host: "db.dev.internal" },
    staging: { count: 12, host: "db.staging.internal" },
    production: { count: 12, host: "db.prod.internal" },
  },
  development: {
    development: { count: 14, host: "db.dev.internal" },
    staging: { count: 13, host: "db.staging.internal" },
  },
  "feature/payment": {
    development: { count: 13, host: "db.dev.internal" },
  },
};

const POINTS = [
  {
    icon: GitBranch,
    title: "Branch is the history line",
    body: "Feature work gets its own configuration branch, so staging experiments never touch production values.",
  },
  {
    icon: Layers,
    title: "Environment is the deploy target",
    body: "The same branch carries development, staging, and production sets — switched in the CLI or the UI, never by editing files by hand.",
  },
  {
    icon: Lock,
    title: "Guardrails where they matter",
    body: "Production exists only where it should. Feature branches cannot even open a production cell, and main can require a pull request to change it.",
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
      className="border-b border-line"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          <Reveal>
            <h2
              id="environments-heading"
              className="title text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink"
            >
              Branches × environments, without the mix-ups.
            </h2>
            <p className="lede mt-5 max-w-[54ch] text-[1.0625rem] leading-relaxed text-ink-2">
              Development values and production values are different
              configurations, not different files on someone&rsquo;s laptop.
              Renv keeps the whole matrix in one repository — pick a cell to
              inspect it.
            </p>
          </Reveal>
          <div className="mt-10 space-y-7">
            {POINTS.map((point, i) => {
              const Icon = point.icon;
              return (
                <Reveal key={point.title} delay={i * 0.07}>
                  <div className="flex gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pine-soft text-pine">
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div>
                      <h3 className="font-semibold text-ink">{point.title}</h3>
                      <p className="mt-1 max-w-[50ch] leading-relaxed text-ink-2">
                        {point.body}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        <Reveal delay={0.1} y={32}>
          <div className="rounded-[20px] border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-center gap-2 text-[0.875rem] font-medium text-ink-3">
              <MousePointerClick size={16} className="text-pine" />
              acme/backend — configuration matrix
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] border-separate border-spacing-1.5">
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="px-2 text-left text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase"
                    >
                      Branch \ Env
                    </th>
                    {ENVS.map((env) => (
                      <th
                        key={env}
                        scope="col"
                        className="px-2 text-center text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase"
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
                        {branch}
                        {branch === "main" && (
                          <Lock
                            size={12}
                            className="ml-1.5 inline text-pine"
                            aria-label="Protected branch"
                          />
                        )}
                      </th>
                      {ENVS.map((env) => {
                        const c = cells[env];
                        const active =
                          selected.branch === branch && selected.env === env;
                        if (!c) {
                          return (
                            <td key={env}>
                              <span
                                className="flex h-14 items-center justify-center rounded-xl border border-dashed border-line bg-surface-2/50 text-ink-3"
                                title={`No ${env} configuration on ${branch}`}
                              >
                                <Lock size={14} />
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
                              className={`press flex h-14 w-full flex-col items-center justify-center rounded-xl border transition-colors ${
                                active
                                  ? "border-pine bg-pine-soft text-pine-strong shadow-card"
                                  : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
                              }`}
                            >
                              <span className="tnum text-[0.9375rem] leading-tight font-bold">
                                {c.count}
                              </span>
                              <span className="text-[0.6875rem] leading-tight font-medium tracking-wide uppercase">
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

            {cell && (
              <div
                aria-live="polite"
                className="mt-5 rounded-xl bg-surface-2/70 px-4 py-3.5 font-mono text-[0.8125rem] text-ink-2"
              >
                <span className="text-ink">
                  {selected.branch}/{selected.env}
                </span>{" "}
                · {cell.count} variables · DATABASE_URL → {cell.host}
                {selected.env === "production" && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-warn-bg px-2 py-0.5 font-sans text-[0.6875rem] font-bold tracking-wide text-warn uppercase">
                    <Lock size={10} strokeWidth={3} /> Protected
                  </span>
                )}
              </div>
            )}
            <p className="mt-3 text-[0.75rem] text-ink-3">
              Illustrative counts. Cells that don&rsquo;t exist can&rsquo;t be
              opened by accident.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
