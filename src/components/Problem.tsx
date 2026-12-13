"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  Archive,
  GitCompare,
  History,
  RotateCcw,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "./SplitHeading";
import { SpotlightCard } from "./fx/SpotlightCard";

const PAINS = [
  {
    icon: Archive,
    title: "Scattered forever",
    meta: "Searchable history",
    body: "Chat history is forwardable, indexed, and impossible to recall. A secret pasted once stays in workspace exports, screenshots, and DM threads.",
    span: "lg:col-span-7",
  },
  {
    icon: History,
    title: "No history, no rollback",
    meta: "Silent drift",
    body: "Teams lose track of which database URL staging used last Tuesday or who rotated the JWT secret before deploy.",
    span: "lg:col-span-5",
  },
  {
    icon: GitCompare,
    title: "No review, no guardrails",
    meta: "Unchecked pastes",
    body: "Anyone can paste a production credential into a development thread. There is no diff, no approval, and no branch protection.",
    span: "lg:col-span-5",
  },
  {
    icon: UserPlus,
    title: "Onboarding by DM",
    meta: "Manual assembly",
    body: "New teammates wait for someone to piece together a .env from fragments. Revoking one person means rotating secrets nobody can list.",
    span: "lg:col-span-7",
  },
];

const MESSAGES = [
  {
    initials: "M",
    name: "Maya · DevOps",
    time: "09:41",
    body: "new prod db is live, use this:",
    code: "DATABASE_URL=postgres://•••@db.internal/prod",
    copies: ["Workspace search index", "3 developer laptops"],
  },
  {
    initials: "L",
    name: "Leo · Frontend",
    time: "09:44",
    body: "what redis does staging use?",
    code: "REDIS_URL=redis://cache.staging.internal:6379",
    copies: ["Workspace search index", "Mobile push cache", "Screenshot"],
  },
  {
    initials: "Y",
    name: "You",
    time: "10:02",
    body: "rotated JWT_SECRET, sent the new value in your DMs",
    code: "JWT_SECRET=••••••••••••••••",
    mine: true,
    copies: ["DM thread", "Export archive", "Offline notification log"],
  },
];

export function Problem() {
  const [visibleCount, setVisibleCount] = useState(3);

  const replay = () => {
    setVisibleCount(1);
    setTimeout(() => setVisibleCount(2), 450);
    setTimeout(() => setVisibleCount(3), 900);
  };

  const activeCopies = MESSAGES.slice(0, visibleCount).flatMap((m) => m.copies);

  return (
    <section
      aria-labelledby="problem-heading"
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
          <div>
            <h2
              id="problem-heading"
              className="title text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
            >
              <SplitHeading text="Secrets don't belong in chat." />
            </h2>
            <p className="lede mt-4 max-w-[54ch] text-base leading-relaxed text-ink-2">
              Teams ship every day, and each release can add a variable. When
              updates travel through group chat, copies drift, reviews never
              happen, and old credentials outlive access.
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink-2">
            <span className="flex items-center gap-2">
              <ShieldAlert size={16} className="shrink-0 text-ink" />
              <span>
                <strong className="tnum font-semibold text-ink">
                  {activeCopies.length}
                </strong>{" "}
                untracked copies created in 21 minutes
              </span>
            </span>
            <button
              type="button"
              onClick={replay}
              className="press inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink transition-colors hover:border-ink"
            >
              <RotateCcw size={12} />
              Replay
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          {/* Chat leak transcript inside architectural bezel */}
          <div className="bezel-frame rounded-2xl border border-line-strong/60 p-2">
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="flex h-11 items-center gap-2.5 border-b border-line bg-canvas/70 px-4">
                <span className="font-mono text-sm font-medium text-ink">
                  #general
                </span>
                <span className="text-xs text-ink-3">team chat</span>
                <span className="ml-auto rounded border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-3">
                  Illustrative
                </span>
              </div>

              <div className="space-y-5 px-4 py-5">
                <AnimatePresence initial={false}>
                  {MESSAGES.slice(0, visibleCount).map((m) => (
                    <motion.div
                      key={m.name}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="flex gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold ${
                          m.mine
                            ? "bg-ink text-white"
                            : "bg-surface-2 text-ink-2"
                        }`}
                      >
                        {m.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.8125rem]">
                          <span className="font-medium text-ink">{m.name}</span>{" "}
                          <span className="tnum text-ink-3">{m.time}</span>
                        </p>
                        <p className="mt-0.5 text-[0.9375rem] text-ink-2">
                          {m.body}
                        </p>
                        <code className="mt-2 block overflow-x-auto rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-[0.75rem] whitespace-nowrap text-ink-2">
                          {m.code}
                        </code>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="border-t border-line bg-canvas/60 px-4 py-3 text-[0.8125rem] text-ink-3">
                Every message above stays searchable after rotation.
              </div>
            </div>
          </div>

          {/* Asymmetric 12-col bento of consequences */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {PAINS.map((pain) => {
              const Icon = pain.icon;
              return (
                <SpotlightCard
                  key={pain.title}
                  className={`p-5 sm:p-6 ${pain.span}`}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
                          <Icon size={15} strokeWidth={2} />
                        </span>
                        <span className="font-mono text-[11px] text-ink-3">
                          {pain.meta}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-semibold tracking-tight text-ink">
                        {pain.title}
                      </h3>
                      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">
                        {pain.body}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
