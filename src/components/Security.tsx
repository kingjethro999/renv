"use client";

import {
  ArrowRight,
  KeyRound,
  Laptop,
  LockKeyhole,
  Server,
  Users,
} from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "./SplitHeading";
import { CryptoFlowCanvas } from "./fx/CryptoFlowCanvas";
import { SpotlightCard } from "./fx/SpotlightCard";

const FLOW = [
  {
    icon: Laptop,
    title: "Your device",
    visibility: "Plaintext in browser or CLI memory",
    payload: "DATABASE_URL=postgres://app:secret@db.internal/prod",
    body: "Plaintext variables are encrypted here, and only here.",
  },
  {
    icon: KeyRound,
    title: "Wrapped keys",
    visibility: "ECDH P-256 + AES-256-GCM envelope",
    payload: "s1$9fA2mP...$7xC9...$kL4wE8...",
    body: "Repository keys are wrapped to authorized devices and never stored raw.",
  },
  {
    icon: Server,
    title: "Renv servers",
    visibility: "Zero-knowledge storage (ciphertext only)",
    payload: "enc:v1$4mN6bV8c$3zL5kJ7h$gF9dS1aP3oI5",
    body: "We store and sync ciphertext. There is nothing to read or leak.",
  },
  {
    icon: Users,
    title: "Teammate device",
    visibility: "Unwrapped locally with explicit grant",
    payload: "DATABASE_URL=postgres://app:secret@db.internal/prod",
    body: "Decryption happens on their machine, only with a grant you issued.",
  },
];

const POINTS = [
  {
    title: "No platform master key",
    body: "Recovery uses your recovery phrase plus threshold recovery administrators and trusted devices. If everything is lost, access is lost permanently.",
  },
  {
    title: "Revocation with honest limits",
    body: "Removing a collaborator ends future access and rotates keys. It cannot un-copy a value already downloaded, and the audit log records who saw what.",
  },
  {
    title: "Metadata logged, values never",
    body: "Who changed what, when, and under which policy is recorded for review. Secret values never touch logs, backups, or support tools.",
  },
];

export function Security() {
  const [activeStage, setActiveStage] = useState(2);
  const current = FLOW[activeStage] ?? FLOW[0]!;

  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="border-b border-line"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="max-w-3xl">
          <h2
            id="security-heading"
            className="title text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
          >
            <SplitHeading text="Zero data readable. Even by us." />
          </h2>
          <p className="lede mt-4 max-w-[60ch] leading-relaxed text-ink-2">
            Most vaults encrypt your secrets and hold the keys. Renv never holds
            a key that can open your repository. Encryption runs on your device,
            so the server stores ciphertext only.
          </p>
        </div>

        {/* Animated packet stream + interactive 4-stage flow */}
        <div className="bezel-frame mt-12 rounded-2xl border border-line-strong/60 p-2 sm:p-2.5">
          <div className="rounded-xl border border-line bg-surface p-4 sm:p-6">
            <CryptoFlowCanvas activeStage={activeStage} />

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FLOW.map((node, i) => {
                const Icon = node.icon;
                const active = i === activeStage;
                return (
                  <button
                    key={node.title}
                    type="button"
                    onClick={() => setActiveStage(i)}
                    aria-pressed={active}
                    className={`press rounded-xl border p-4 text-left transition-colors ${
                      active
                        ? "border-pine bg-pine-soft/45"
                        : "border-line bg-canvas/50 hover:border-line-strong hover:bg-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon
                        size={19}
                        strokeWidth={1.85}
                        className={active ? "text-pine" : "text-ink"}
                      />
                      <span className="font-mono text-[11px] text-ink-3">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[0.9375rem] font-medium text-ink">
                      {node.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-2">
                      {node.body}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-canvas px-4 py-3 font-mono text-xs">
              <span className="text-pine-strong">{current.visibility}</span>
              <span className="truncate text-ink-2">{current.payload}</span>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {POINTS.map((point) => (
            <SpotlightCard key={point.title} className="p-5 sm:p-6">
              <h3 className="font-medium text-ink">{point.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">
                {point.body}
              </p>
            </SpotlightCard>
          ))}
        </div>

        <p className="mt-10 inline-flex flex-wrap items-center gap-2 text-[0.9375rem] text-ink-2">
          <LockKeyhole size={15} className="text-ink-3" />
          Read the key hierarchy, recovery model, and threat table:
          <a
            href="https://github.com/kingjethro999/renv/blob/main/docs/security-model.md"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
          >
            docs/security-model.md
            <ArrowRight size={14} strokeWidth={2.25} />
          </a>
        </p>
      </div>
    </section>
  );
}
