"use client";

import { Check, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "./SplitHeading";
import { CipherParticleField } from "./fx/CipherParticleField";

const POINTS = [
  {
    title: "Policies, not coarse roles",
    body: "Administrators compose custom policies from actions and resources, then attach them to users or groups and update them anytime.",
  },
  {
    title: "Explicit allow and deny",
    body: "Scopes run organization, repository, environment, file, and variable. An explicit deny overrides any matching allow.",
  },
  {
    title: "Enforced by wrapped keys",
    body: "Hiding a value in the UI does not protect it. Decryption requires a wrapped key, so a denied user cannot read the ciphertext.",
  },
  {
    title: "Every decision logged",
    body: "Grants, denials, decrypts, approvals, and revocations land in an audit trail your security team can query.",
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

const PROBES = [
  {
    id: "prod-decrypt",
    label: "Decrypt production/DATABASE_URL",
    action: "variables:decrypt",
    resource: "production/*",
    keyNote: "Production key wrap omitted",
  },
  {
    id: "dev-create",
    label: "Create development/CHECKOUT_V2",
    action: "variables:create",
    resource: "development/*",
    keyNote: "Development key wrapped to device",
  },
  {
    id: "main-approve",
    label: "Approve PR #42 on branch/main",
    action: "pullrequests:approve",
    resource: "branch/main",
    keyNote: "Metadata review only",
  },
] as const;

export function Access() {
  const [rows, setRows] = useState<PolicyRow[]>(INITIAL_ROWS);
  const [probeId, setProbeId] = useState<(typeof PROBES)[number]["id"]>(
    "prod-decrypt"
  );

  const toggle = (idx: number, effect: "allow" | "deny") =>
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, effect } : row))
    );

  const activeProbe = PROBES.find((p) => p.id === probeId) ?? PROBES[0]!;
  const matchedRule = rows.find(
    (r) => r.action === activeProbe.action && r.resource === activeProbe.resource
  );
  const allowed = matchedRule?.effect === "allow";

  return (
    <section
      aria-labelledby="access-heading"
      className="relative overflow-hidden border-b border-night-line bg-night text-night-ink"
    >
      <CipherParticleField theme="dark" density={32} className="opacity-45" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="max-w-3xl">
          <h2
            id="access-heading"
            className="title text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-night-ink"
          >
            <SplitHeading text="Permissions like AWS IAM, enforced by cryptography." />
          </h2>
          <p className="lede mt-4 max-w-[58ch] leading-relaxed text-night-ink-2">
            A frontend developer may create development variables and open pull
            requests, yet be blocked from decrypting production or approving
            merges. Policies state the rule; wrapped keys enforce it.
          </p>
        </div>

        {/* Interactive Split Policy Lab */}
        <div className="mt-12 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="bezel-frame-dark rounded-2xl border border-night-line p-2">
            <div className="overflow-hidden rounded-xl border border-night-line bg-night">
              <div className="flex flex-wrap items-center gap-2.5 border-b border-night-line px-4 py-3">
                <code className="font-mono text-[0.8125rem] font-medium text-night-ink">
                  frontend-developer
                </code>
                <span className="rounded border border-night-line bg-night-surface px-1.5 py-0.5 text-[11px] font-medium text-night-ink-2">
                  custom policy
                </span>
                <span className="tnum ml-auto text-xs text-night-ink-2">
                  attached to 6 people
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px]">
                  <thead>
                    <tr className="border-b border-night-line text-left">
                      <th
                        scope="col"
                        className="px-4 py-2.5 text-[11px] font-medium tracking-wide text-night-ink-2 uppercase"
                      >
                        Action
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-2.5 text-[11px] font-medium tracking-wide text-night-ink-2 uppercase"
                      >
                        Resource
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2.5 text-right text-[11px] font-medium tracking-wide text-night-ink-2 uppercase"
                      >
                        Effect
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-night-line">
                    {rows.map((row, i) => (
                      <tr key={`${row.action}-${row.resource}`}>
                        <td className="px-4 py-3 font-mono text-[0.8125rem] font-medium text-night-ink">
                          {row.action}
                        </td>
                        <td className="px-3 py-3 font-mono text-[0.8125rem] text-night-ink-2">
                          {row.resource}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="ml-auto flex w-fit items-center gap-0.5 rounded-md border border-night-line bg-night-surface p-0.5"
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
                                      ? "bg-mint text-ink"
                                      : "bg-night-surface-2 text-night-ink ring-1 ring-night-ink-2/50"
                                    : "text-night-ink-2 hover:text-night-ink"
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
              <div className="border-t border-night-line px-4 py-3 text-xs text-night-ink-2">
                Flip any rule and inspect the evaluation trace on the right.
                Illustrative demo data.
              </div>
            </div>
          </div>

          {/* Live Evaluation Trace */}
          <div className="flex flex-col justify-between rounded-2xl border border-night-line bg-night-surface p-5 sm:p-6">
            <div>
              <p className="font-mono text-[11px] tracking-wider text-mint uppercase">
                Live policy evaluator
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {PROBES.map((probe) => (
                  <button
                    key={probe.id}
                    type="button"
                    onClick={() => setProbeId(probe.id)}
                    aria-pressed={probeId === probe.id}
                    className={`press rounded-md border px-2.5 py-1.5 text-left font-mono text-xs transition-colors ${
                      probeId === probe.id
                        ? "border-mint/50 bg-night text-night-ink"
                        : "border-night-line bg-night/50 text-night-ink-2 hover:text-night-ink"
                    }`}
                  >
                    {probe.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-3 rounded-xl border border-night-line bg-night p-4 font-mono text-xs">
                <div className="flex items-center justify-between text-night-ink-2">
                  <span>1. Rule match</span>
                  <span className="text-night-ink">{activeProbe.action}</span>
                </div>
                <div className="flex items-center justify-between text-night-ink-2">
                  <span>2. Scope check</span>
                  <span className="text-night-ink">{activeProbe.resource}</span>
                </div>
                <div className="flex items-center justify-between text-night-ink-2">
                  <span>3. Cryptographic gate</span>
                  <span className={allowed ? "text-mint" : "text-night-ink-2"}>
                    {allowed ? activeProbe.keyNote : "Key wrap withheld (403)"}
                  </span>
                </div>
              </div>
            </div>

            <div
              aria-live="polite"
              className={`mt-5 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                allowed
                  ? "border-mint/40 bg-mint/10 text-mint"
                  : "border-night-line bg-night text-night-ink-2"
              }`}
            >
              {allowed ? (
                <ShieldCheck size={17} className="shrink-0 text-mint" />
              ) : (
                <ShieldAlert size={17} className="shrink-0 text-night-ink-2" />
              )}
              <span className="font-mono text-xs">
                {allowed
                  ? `ALLOW: ${activeProbe.action} permitted and audited`
                  : `DENY: ${activeProbe.action} blocked before ciphertext leaves server`}
              </span>
              {allowed ? (
                <Check size={14} className="ml-auto shrink-0" />
              ) : (
                <Lock size={14} className="ml-auto shrink-0" />
              )}
            </div>
          </div>
        </div>

        {/* 4 policy principles */}
        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {POINTS.map((point) => (
            <div key={point.title} className="border-t border-night-line pt-5">
              <h3 className="font-medium text-night-ink">{point.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-night-ink-2">
                {point.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
