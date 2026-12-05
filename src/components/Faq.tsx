import { ChevronDown } from "lucide-react";
import { Reveal } from "./Reveal";

const FAQS = [
  {
    q: "Can Renv read my environment variables?",
    a: "No. Encryption happens on your device with keys wrapped to authorized devices. Our servers store and sync ciphertext only — there is no master key and no plaintext to leak.",
  },
  {
    q: "What happens if I lose my encryption keys?",
    a: "Recovery uses a recovery phrase created at setup, threshold approval from designated recovery administrators, and trusted devices. If every path is lost, the data is permanently inaccessible. That is the documented cost of zero-knowledge storage, stated plainly instead of papered over with a backdoor.",
  },
  {
    q: "Can someone review a change without seeing secret values?",
    a: "Yes — that is the point of configuration pull requests. Reviewers see variable names, target environment, and the author's intent, and can approve without holding a decrypt grant for production values.",
  },
  {
    q: "What file types can a repository hold?",
    a: ".env files and their variants, JSON, YAML, TOML, INI, certificates, and Docker configuration. renv init auto-detects candidates in your project and asks you to confirm before anything is uploaded.",
  },
  {
    q: "Does the CLI upload every file it finds?",
    a: "Never automatically. Detection presents a selection list; source files are ignored, and sensitive files such as private keys are flagged for deliberate handling.",
  },
  {
    q: "Is Renv open source?",
    a: "Yes. This codebase is MIT-licensed and developed in public. The hosted service is what keeps your ciphertext safe — the code that protects it can be inspected by anyone.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="border-b border-line">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <h2
              id="faq-heading"
              className="title text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink"
            >
              Straight answers.
            </h2>
            <p className="lede mt-5 max-w-[42ch] leading-relaxed text-ink-2">
              The questions every security-minded team asks first — answered
              the way the architecture actually behaves.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div>
              {FAQS.map((faq) => (
                <details key={faq.q} className="group border-t border-line last:border-b">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[1.0625rem] font-medium text-ink transition-colors hover:text-ink-2 [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <ChevronDown
                      size={17}
                      className="shrink-0 text-ink-3 transition-transform duration-300 group-open:rotate-180"
                    />
                  </summary>
                  <p className="max-w-[62ch] pb-6 leading-relaxed text-ink-2">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
