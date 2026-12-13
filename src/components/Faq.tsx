"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { SplitHeading } from "./SplitHeading";

const FAQS = [
  {
    q: "Can Renv read my environment variables?",
    a: "No. Encryption happens on your device with keys wrapped to authorized devices. Our servers store and sync ciphertext only, with no master key and no plaintext to leak.",
  },
  {
    q: "What happens if I lose my encryption keys?",
    a: "Recovery uses a recovery phrase created at setup, threshold approval from designated recovery administrators, and trusted devices. If every path is lost, the data stays permanently inaccessible.",
  },
  {
    q: "Can someone review a change without seeing secret values?",
    a: "Yes. Reviewers see variable names, target environment, and the author's intent, and can approve pull requests without holding a decrypt grant for production values.",
  },
  {
    q: "What file types can a repository hold?",
    a: ".env files and their variants, JSON, YAML, TOML, INI, certificates, and Docker configuration. renv init scans your project for candidates and asks you to confirm before uploading.",
  },
  {
    q: "Does the CLI upload every file it finds?",
    a: "Never automatically. Detection shows a selection list; source files are ignored, and sensitive files such as private keys are flagged for explicit handling.",
  },
  {
    q: "Is Renv open source?",
    a: "Yes. This codebase is MIT licensed and developed in public so anyone can inspect the cryptography and client code.",
  },
];

export function Faq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section aria-labelledby="faq-heading" className="border-b border-line">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2
              id="faq-heading"
              className="title text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
            >
              <SplitHeading text="Straight answers." />
            </h2>
            <p className="lede mt-4 max-w-[42ch] leading-relaxed text-ink-2">
              The questions security-minded teams ask first, answered the way
              the architecture actually behaves.
            </p>
          </div>

          <div>
            {FAQS.map((faq, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={faq.q}
                  className="border-t border-line last:border-b"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left text-[1.0625rem] font-medium text-ink transition-colors hover:text-ink-2"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={17}
                      className={`shrink-0 text-ink-3 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-180 text-ink" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: 0.28,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[62ch] pb-6 leading-relaxed text-ink-2">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
