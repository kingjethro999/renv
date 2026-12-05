"use client";

import { FileKey2, KeyRound, ScrollText, ShieldX } from "lucide-react";
import { useState } from "react";
import { Reveal } from "./Reveal";

const POINTS = [
  {
    icon: FileKey2,
    title: "Policies, not just roles",
    body: "Like AWS IAM, administrators compose custom policies from actions and resources — then attach them to users or groups and tune them anytime.",
  },
  {
    icon: ShieldX,
    title: "Explicit allow and deny",
    body: "Scopes run organization → repository → environment → file → variable. An explicit deny always wins, including over a broad allow.",
  },
  {
    icon: KeyRound,
    title: "Cryptography enforces it",
    body: "Hiding a value in the UI is not security. Decryption requires a wrapped key, so a policy denial means the bytes genuinely cannot be read.",
  },
  {
    icon: ScrollText,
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
    <section aria-labelledby="access-heading" className="border-b border-line">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          <Reveal>
            <h2
              id="access-heading"
              className="title text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink"
            >
              Permissions like AWS IAM — enforced by cryptography.
            </h2>
            <p className="lede mt-5 max-w-[54ch] text-[1.0625rem] leading-relaxed text-ink-2">
              A frontend developer may create development variables and open
              pull requests, yet be denied from decrypting production or
              approving merges. Policies say so; wrapped keys make it true.
            </p>
          </Reveal>
          <div className="mt-10 space-y-7">
            {POINTS.map((point, i) => {
              const Icon = point.icon;
              return (
                <Reveal key={point.title} delay={i * 0.07}>
                  <div className="flex gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-pine">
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
          <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
              <code className="font-mono text-[0.9375rem] font-semibold text-ink">
                frontend-developer
              </code>
              <span className="rounded-full bg-pine-soft px-2.5 py-1 text-[0.75rem] font-semibold text-pine-strong">
                Custom policy
              </span>
              <span className="ml-auto text-[0.8125rem] text-ink-3">
                attached to 6 people
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px]">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th scope="col" className="px-5 py-3 text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase">
                      Action
                    </th>
                    <th scope="col" className="px-3 py-3 text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase">
                      Resource
                    </th>
                    <th scope="col" className="px-5 py-3 text-right text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase">
                      Effect
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((row, i) => (
                    <tr key={`${row.action}-${row.resource}`}>
                      <td className="px-5 py-3.5 font-mono text-[0.875rem] font-medium text-ink">
                        {row.action}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-[0.875rem] text-ink-2">
                        {row.resource}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className="ml-auto flex w-fit items-center gap-0.5 rounded-full bg-surface-2 p-1"
                          role="group"
                          aria-label={`Effect for ${row.action} on ${row.resource}`}
                        >
                          {(["allow", "deny"] as const).map((effect) => (
                            <button
                              key={effect}
                              type="button"
                              aria-pressed={row.effect === effect}
                              onClick={() => toggle(i, effect)}
                              className={`press rounded-full px-3 py-1.5 text-[0.8125rem] font-semibold capitalize transition-all ${
                                row.effect === effect
                                  ? effect === "allow"
                                    ? "bg-pine text-white shadow-card"
                                    : "bg-danger text-white shadow-card"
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

            <div className="border-t border-line bg-surface-2/50 px-5 py-3.5 text-[0.8125rem] leading-relaxed text-ink-3">
              Deny always wins. Flip a row to feel the model — in the real
              product, changes apply instantly and land in the audit log.
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
