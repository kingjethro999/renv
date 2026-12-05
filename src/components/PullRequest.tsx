"use client";

import { Check, GitPullRequest, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Reveal } from "./Reveal";

const POINTS = [
  {
    title: "Propose like code",
    body: "Pushing to a protected branch opens a pull request instead of landing silently. The author writes why the change exists.",
  },
  {
    title: "Review without decrypting",
    body: "Reviewers see variable names, targets, and intent. Production values stay encrypted unless policy also grants decryption.",
  },
  {
    title: "Approval becomes a commit",
    body: "Merging writes an attributed commit with full history. Any state can be restored with renv rollback.",
  },
];

const CHANGES = [
  {
    badge: "+",
    badgeClass: "bg-pine-soft text-pine-strong",
    name: "PAYMENT_WEBHOOK_SECRET",
    note: "new · needed by the billing webhook",
  },
  {
    badge: "~",
    badgeClass: "bg-warn-bg text-warn",
    name: "DATABASE_URL",
    note: "rotated · staging only",
  },
  {
    badge: "=",
    badgeClass: "bg-surface-2 text-ink-3",
    name: "JWT_SECRET",
    note: "unchanged · value hidden, no decrypt grant",
  },
];

type Stage = "idle" | "approved" | "merged";

export function PullRequest() {
  const [stage, setStage] = useState<Stage>("idle");

  return (
    <section aria-labelledby="pr-heading" className="border-b border-line">
      <div className="mx-auto grid w-full max-w-6xl items-start gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          <Reveal>
            <h2
              id="pr-heading"
              className="title text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink"
            >
              Pull requests for configuration.
            </h2>
            <p className="lede mt-4 max-w-[54ch] leading-relaxed text-ink-2">
              A frontend developer ships a page overnight and needs one new
              variable. Instead of dropping it in chat, they open a pull
              request — DevOps reviews, approves, and the change lands with a
              history.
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
          <div className="rounded-lg border border-line bg-surface">
            <div className="border-b border-line px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <GitPullRequest size={17} className="shrink-0 text-ink" />
                <h3 className="min-w-0 truncate text-[0.9375rem] font-medium text-ink">
                  Add PAYMENT_WEBHOOK_SECRET for subscriptions
                </h3>
                <span className="tnum ml-auto shrink-0 text-sm text-ink-3">#42</span>
              </div>
              <p className="mt-1.5 text-[0.8125rem] text-ink-3">
                leo@acme wants to merge{" "}
                <code className="font-mono text-ink-2">feature/payment</code>{" "}
                into <code className="font-mono text-ink-2">main</code> ·
                production
              </p>
            </div>

            <ul className="divide-y divide-line">
              {CHANGES.map((change) => (
                <li key={change.name} className="flex items-center gap-3 px-4 py-3">
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-xs font-bold ${change.badgeClass}`}
                  >
                    {change.badge}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-[0.8125rem] font-medium text-ink">
                      {change.name}
                    </span>
                    <span className="block truncate text-[0.75rem] text-ink-3">
                      {change.note}
                    </span>
                  </span>
                  <span className="masked ml-auto shrink-0 text-[0.75rem] text-ink-3">
                    ••••••••••••
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3.5">
              <span className="flex items-center gap-1.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-surface-2 font-mono text-[11px] font-semibold text-ink-2">
                  M
                </span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-surface-2 font-mono text-[11px] font-semibold text-ink-2">
                  S
                </span>
              </span>
              <span className="text-[0.8125rem] text-ink-3">
                maya@acme, sam@acme reviewing
              </span>

              <span className="ml-auto flex items-center gap-2">
                {stage === "merged" ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-pine">
                      <Check size={15} strokeWidth={2.5} />
                      Merged — commit created
                    </span>
                    <button
                      type="button"
                      onClick={() => setStage("idle")}
                      className="press inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[0.8125rem] font-medium text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      <RotateCcw size={12} />
                      Reset demo
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={stage === "approved"}
                      onClick={() => setStage("approved")}
                      className={`press inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[0.8125rem] font-medium transition-colors ${
                        stage === "approved"
                          ? "border border-line-strong bg-surface-2 text-ink"
                          : "border border-line-strong bg-surface text-ink hover:border-ink"
                      } disabled:cursor-default`}
                    >
                      {stage === "approved" && <Check size={14} strokeWidth={2.5} />}
                      {stage === "approved" ? "Approved" : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={stage !== "approved"}
                      className="press inline-flex items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-[0.8125rem] font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-3 disabled:opacity-100"
                    >
                      <GitPullRequest size={14} strokeWidth={2.25} />
                      Merge
                    </button>
                  </>
                )}
              </span>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-ink-3">
            Illustrative demo. Try approving, then merging.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
