"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Terminal } from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "./SplitHeading";
import { CipherParticleField } from "./fx/CipherParticleField";
import { DecryptedText } from "./fx/DecryptedText";

const STEPS = [
  {
    n: "01",
    title: "Detect and bind",
    body: "renv init scans your directory for .env, JSON, YAML, TOML, Docker, and certificate files. Confirm your selection and write a .renv/ folder linking the repo, branch, and environment.",
    code: "renv init",
    tag: ".renv bound",
    output: [
      "Scanning workspace for configuration candidates...",
      "Selected: .env, config/database.yaml, docker-compose.yml",
      "Bound workspace to acme/backend (main / development)",
    ],
  },
  {
    n: "02",
    title: "Encrypt and push",
    body: "Every value is encrypted locally with AES-256-GCM before upload. Each push creates an attributed commit, or opens a pull request when the branch requires review.",
    code: 'renv push -m "rotate db credentials"',
    tag: "AES-256-GCM",
    output: [
      "Encrypting 5 variables with repository DEK (AAD bound)...",
      "Uploading ciphertext only (0 plaintext bytes sent)",
      "Created commit c8f3a19 on feature/payment",
    ],
  },
  {
    n: "03",
    title: "Review and merge",
    body: "Reviewers inspect variable names, target environment, and author notes before approval. Production values stay encrypted unless policy grants a wrapped key.",
    code: "renv diff",
    tag: "PR #42 opened",
    output: [
      "Comparing feature/payment -> main (production)",
      "+ PAYMENT_WEBHOOK_SECRET  (new, billing webhook)",
      "~ DATABASE_URL            (rotated, staging only)",
    ],
  },
  {
    n: "04",
    title: "Sync everywhere",
    body: "Authorized teammates pull the same encrypted state onto any enrolled machine. renv run injects variables into your dev process without touching disk.",
    code: "renv run -- npm run dev",
    tag: "0 plaintext files",
    output: [
      "Unwrapping repository DEK in process memory...",
      "Injected 12 variables into child process env",
      "Ready on http://localhost:3000 (disk untouched)",
    ],
  },
];

export function Workflow() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STEPS[activeIdx] ?? STEPS[0]!;

  return (
    <section
      id="workflow"
      aria-labelledby="workflow-heading"
      className="relative overflow-hidden border-b border-night-line bg-night text-night-ink"
    >
      <CipherParticleField theme="dark" density={38} className="opacity-55" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2
              id="workflow-heading"
              className="title max-w-3xl text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-night-ink"
            >
              <SplitHeading text="Configuration changes, handled like code." />
            </h2>
            <p className="lede mt-4 max-w-[58ch] leading-relaxed text-night-ink-2">
              Four steps replace the group chat relay: bind the project, push
              encrypted changes, review diffs, and sync the same truth to every
              machine.
            </p>
          </div>
          <span className="rounded-md border border-night-line bg-night-surface px-3 py-1.5 font-mono text-xs text-mint">
            Select a stage to inspect
          </span>
        </div>

        {/* 4-stage interactive selector */}
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, idx) => {
            const active = idx === activeIdx;
            return (
              <li key={step.n}>
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-pressed={active}
                  className={`press flex h-full w-full flex-col rounded-xl border p-5 text-left transition-colors duration-200 ${
                    active
                      ? "border-mint/50 bg-night-surface"
                      : "border-night-line bg-night-surface/60 hover:border-night-ink-2/40 hover:bg-night-surface"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`tnum font-mono text-xs ${
                        active ? "text-mint" : "text-night-ink-2"
                      }`}
                    >
                      {step.n}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active ? "bg-mint" : "bg-night-line"
                      }`}
                    />
                  </div>
                  <h3 className="mt-4 text-base font-medium text-night-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-night-ink-2">
                    {step.body}
                  </p>
                  <code className="mt-auto inline-block pt-4 font-mono text-xs text-mint">
                    $ {step.code}
                  </code>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Live terminal playback frame */}
        <div className="bezel-frame-dark mt-8 rounded-2xl border border-night-line p-2">
          <div className="overflow-hidden rounded-xl border border-night-line bg-night">
            <div className="flex h-11 items-center gap-2.5 border-b border-night-line px-4">
              <Terminal size={14} className="text-mint" />
              <span className="font-mono text-xs text-night-ink-2">
                ~/projects/acme-backend
              </span>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded border border-night-line bg-night-surface px-2 py-0.5 font-mono text-[11px] text-mint">
                <Check size={11} />
                {current.tag}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.n}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-2.5 px-4 py-5 font-mono text-[0.8125rem] leading-relaxed"
              >
                <p>
                  <span className="text-mint">$ </span>
                  <span className="text-night-ink">{current.code}</span>
                </p>
                {current.output.map((line, i) => (
                  <p key={i} className="pl-4 text-night-ink-2">
                    <DecryptedText
                      text={line}
                      trigger="mount"
                      durationMs={320 + i * 110}
                    />
                  </p>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
