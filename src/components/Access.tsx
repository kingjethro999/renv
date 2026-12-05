"use client";
import { SplitHeading } from "./SplitHeading";
import { GsapReveal } from "./GsapReveal";

import { useState } from "react";

const POINTS = [
  {
    title: "Policies, not just roles",
    body: "Like AWS IAM, administrators compose custom policies from actions and resources — then attach them to users or groups and tune them anytime.",
  },
  {
    title: "Explicit allow and deny",
    body: "Scopes run organization → repository → environment → file → variable. An explicit deny always wins, including over a broad allow.",
  },
  {
    title: "Cryptography enforces it",
    body: "Hiding a value in the UI is not security. Decryption requires a wrapped key, so a policy denial means the bytes genuinely cannot be read.",
  },
  {
    title: "Every decision is logged",
    body: "Grants, denials, decrypts, approvals, and revocations land in an audit trail your security team can actually interrogate.",
  },
];

interface PolicyRow {
  action: string;
  resource: string;
  effect: "allow" | "deny";
}

const INITIAL_ROWS: PolicyRow[] = [
  { action: "variables:decrypt", resource: "production/*", effect: "deny" },
  { action: "variables:create", resource: "development/*", effect: "allow" },
  { action: "variables:list", resource: "repo/backend", effect: "allow" },
  { action: "pullrequests:approve", resource: "branch/main", effect: "deny" },
  { action: "commits:view", resource: "repo/backend", effect: "allow" },
];

export function Access() {
  const [rows, setRows] = useState<PolicyRow[]>(INITIAL_ROWS);

  const toggle = (idx: number, effect: "allow" | "deny") =>
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, effect } : row)),
    );

  return (
    <section aria-labelledby="access-heading" className="border-b border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl items-start gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          
            <h2
              id="access-heading"
              className="title text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink"
            ><SplitHeading text="Permissions like AWS IAM — enforced by cryptography." /></h2>
            <p className="lede mt-4 max-w-[54ch] leading-relaxed text-ink-2">
              A frontend developer may create development variables and open
              pull requests, yet be denied from decrypting production or
              approving merges. Policies say so; wrapped keys make it true.
            </p>
          
          <div className="mt-10">
            {POINTS.map((point) => (
              
                <div key={point.title} className="border-t border-line py-5 last:border-b">
                  <h3 className="font-medium text-ink">{point.title}</h3>
                  <p className="mt-1 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-2">
                    {point.body}
                  </p>
                </div>
              
            ))}
          </div>
        </div>

        
          <GsapReveal>
<div className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex h-11 flex-wrap items-center gap-2.5 border-b border-line px-4">
              <code className="font-mono text-[0.8125rem] font-medium text-ink">
                frontend-developer
              </code>
              <span className="rounded border border-line px-1.5 py-0.5 text-[11px] font-medium text-ink-2">
                custom policy
              </span>
              <span className="tnum ml-auto text-xs text-ink-3">
                attached to 6 people
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px]">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th scope="col" className="px-4 py-2.5 text-[11px] font-medium tracking-wide text-ink-3 uppercase">
                      Action
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-[11px] font-medium tracking-wide text-ink-3 uppercase">
                      Resource
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right text-[11px] font-medium tracking-wide text-ink-3 uppercase">
                      Effect
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((row, i) => (
                    <tr key={`${row.action}-${row.resource}`}>
                      <td className="px-4 py-3 font-mono text-[0.8125rem] font-medium text-ink">
                        {row.action}
                      </td>
                      <td className="px-3 py-3 font-mono text-[0.8125rem] text-ink-2">
                        {row.resource}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="ml-auto flex w-fit items-center gap-0.5 rounded-md border border-line p-0.5"
                          role="group"
                          aria-label={`Effect for ${row.action} on ${row.resource}`}
                        >
                          {(["allow", "deny"] as const).map((effect) => (
                            <button
                              key={effect}
                              type="button"
                              aria-pressed={row.effect === effect}
                              onClick={() => toggle(i, effect)}
                              className={`press rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                                row.effect === effect
                                  ? effect === "allow"
                                    ? "bg-ink text-white"
                                    : "bg-surface-2 text-ink shadow-[inset_0_0_0_1px_var(--color-ink)]"
                                  : "text-ink-3 hover:text-ink"
                              }`}
                            >
                              {effect}
                            </button>
                          ))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-line px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-3">
              Deny always wins. Flip a row to feel the model — in the real
              product, changes apply instantly and land in the audit log.
              Illustrative demo data.
            </div>
          </div>
</GsapReveal>
        
      </div>
    </section>
  );
}
