import {
  ArrowRight,
  KeyRound,
  Laptop,
  LockKeyhole,
  Server,
  Users,
} from "lucide-react";
import { Reveal } from "./Reveal";

const FLOW = [
  {
    icon: Laptop,
    title: "Your device",
    body: "Plaintext variables are encrypted here, and only here.",
  },
  {
    icon: KeyRound,
    title: "Wrapped keys",
    body: "Repository keys are wrapped to authorized devices — never stored raw.",
  },
  {
    icon: Server,
    title: "Renv servers",
    body: "We store and sync ciphertext. There is nothing to read or leak.",
  },
  {
    icon: Users,
    title: "Teammate device",
    body: "Decryption happens on their machine, only with a grant you issued.",
  },
];

const POINTS = [
  {
    title: "No platform master key",
    body: "Recovery uses your recovery phrase plus threshold recovery administrators and trusted devices. If everything is lost, access is lost — that honesty is the price of zero-knowledge, and we pay it openly.",
  },
  {
    title: "Revocation with honest limits",
    body: "Removing a collaborator ends future access and rotates keys. What it cannot do is un-copy a value already downloaded — we say so, and the audit log shows exactly what was exposed.",
  },
  {
    title: "Metadata logged, values never",
    body: "Who changed what, when, and under which policy is recorded for review. The values themselves never touch our logs, backups, or support tools.",
  },
];

export function Security() {
  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="border-b border-line"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          <h2
            id="security-heading"
            className="title max-w-3xl text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink"
          >
            Zero data readable. Even by us.
          </h2>
          <p className="lede mt-4 max-w-[60ch] leading-relaxed text-ink-2">
            Most vaults encrypt your secrets and keep the keys. Renv never
            holds a key that can open your repository — encryption happens on
            your device, and the server only ever sees ciphertext.
          </p>
        </Reveal>

        <Reveal delay={0.06}>
          <div className="mt-12 flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
            {FLOW.map((node, i) => {
              const Icon = node.icon;
              return (
                <div key={node.title} className="flex flex-1 items-center gap-3 max-lg:flex-col">
                  <div className="w-full flex-1 rounded-lg border border-line bg-surface px-4 py-5">
                    <Icon size={20} strokeWidth={1.75} className="text-ink" />
                    <h3 className="mt-3 text-[0.9375rem] font-medium text-ink">{node.title}</h3>
                    <p className="mt-1 text-[0.875rem] leading-relaxed text-ink-2">
                      {node.body}
                    </p>
                  </div>
                  {i < FLOW.length - 1 && (
                    <ArrowRight
                      size={18}
                      className="shrink-0 rotate-90 text-ink-3 lg:rotate-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>

        <div className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-3">
          {POINTS.map((point, i) => (
            <Reveal key={point.title} delay={i * 0.06}>
              <div className="border-t border-ink pt-5">
                <h3 className="font-medium text-ink">{point.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{point.body}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.08}>
          <p className="mt-12 inline-flex flex-wrap items-center gap-2 text-[0.9375rem] text-ink-2">
            <LockKeyhole size={15} className="text-ink-3" />
            Read the full model — key hierarchy, recovery, and threat table:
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
        </Reveal>
      </div>
    </section>
  );
}
