"use client";

import { Lock } from "lucide-react";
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
    title: "Branch is the history line",
    body: "Feature work gets its own configuration branch, so staging experiments never touch production values.",
  },
  {
    title: "Environment is the deploy target",
    body: "The same branch carries development, staging, and production sets — switched in the CLI or the UI, never by editing files by hand.",
  },
  {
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
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto grid w-full max-w-6xl items-start gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          <Reveal>
            <h2
              id="environments-heading"
              className="title text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink"
            >
              Branches × environments, without the mix-ups.
            </h2>
            <p className="lede mt-4 max-w-[54ch] leading-relaxed text-ink-2">
              Development values and production values are different
              configurations, not different files on someone&rsquo;s laptop.
              Renv keeps the whole matrix in one repository — pick a cell to
              inspect it.
            </p>
          </Reveal>
          <div className="mt-10">
            {POINTS.map((point, i) => (
              <Reveal key={point.title} delay={i * 0.05}>
                <div className="border-t border-line py-5 last:border-b">
                  <h3 className="font-medium text-ink">{point.title}</h3>
                  <p className="mt-1 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-2">
                    {point.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.08} y={16}>
          <div className="rounded-lg border border-line bg-surface p-4 sm:p-5">
            <p className="mb-4 font-mono text-xs text-ink-3">
              acme/backend — configuration matrix
            </p>

            <div className="overflow-x-auto">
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
                        {branch}
                        {branch === "main" && (
                          <Lock
                            size={11}
                            className="ml-1.5 inline text-ink-3"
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
                                className="flex h-12 items-center justify-center rounded-md border border-dashed border-line text-ink-3"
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
                              className={`press flex h-12 w-full flex-col items-center justify-center rounded-md border transition-colors ${
                                active
                                  ? "border-ink bg-ink text-white"
                                  : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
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

            {cell && (
              <div
                aria-live="polite"
                className="mt-4 rounded-md border border-line bg-canvas px-3.5 py-3 font-mono text-[0.8125rem] text-ink-2"
              >
                <span className="text-ink">
                  {selected.branch}/{selected.env}
                </span>{" "}
                · {cell.count} variables · DATABASE_URL → {cell.host}
                {selected.env === "production" && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded border border-line-strong px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wide text-ink-2 uppercase">
                    <Lock size={9} strokeWidth={3} /> Protected
                  </span>
                )}
              </div>
            )}
            <p className="mt-3 text-[11px] text-ink-3">
              Illustrative counts. Cells that don&rsquo;t exist can&rsquo;t be
              opened by accident.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
