import {
  ArrowRight,
  KeyRound,
  Laptop,
  LockKeyhole,
  ScrollText,
  Server,
  ShieldCheck,
  UserRoundX,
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
    body: "We store and sync ciphertext. There is nothing to read, leak, or subpoena into plaintext.",
  },
  {
    icon: Users,
    title: "Teammate device",
    body: "Decryption happens on their machine, only with a grant you issued.",
  },
];

const POINTS = [
  {
    icon: ShieldCheck,
    title: "No platform master key",
    body: "Recovery uses your recovery phrase plus threshold recovery administrators and trusted devices. If everything is lost, access is lost — that honesty is the price of zero-knowledge, and we pay it openly.",
  },
  {
    icon: UserRoundX,
    title: "Revocation with honest limits",
    body: "Removing a collaborator ends future access and rotates keys. What it cannot do is un-copy a value already downloaded — we say so, and the audit log shows exactly what was exposed.",
  },
  {
    icon: ScrollText,
    title: "Metadata logged, values never",
    body: "Who changed what, when, and under which policy is recorded for review. The values themselves never touch our logs, backups, or support tools.",
  },
];

export function Security() {
  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <Reveal>
          <h2
            id="security-heading"
            className="title max-w-3xl text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink"
          >
            Zero data readable. Even by us.
          </h2>
          <p className="lede mt-5 max-w-[60ch] text-[1.0625rem] leading-relaxed text-ink-2">
            Most vaults encrypt your secrets and keep the keys. Renv never
            holds a key that can open your repository — encryption happens on
            your device, and the server only ever sees ciphertext.
          </p>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="mt-14 flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
            {FLOW.map((node, i) => {
              const Icon = node.icon;
              return (
                <div key={node.title} className="flex flex-1 items-center gap-3 max-lg:flex-col">
                  <div className="w-full flex-1 rounded-2xl border border-line bg-canvas px-5 py-6 text-center shadow-card">
                    <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-pine-soft text-pine">
                      <Icon size={22} strokeWidth={2} />
                    </span>
                    <h3 className="mt-3.5 font-semibold text-ink">{node.title}</h3>
                    <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">
                      {node.body}
                    </p>
                  </div>
                  {i < FLOW.length - 1 && (
                    <ArrowRight
                      size={20}
                      className="shrink-0 rotate-90 text-pine lg:rotate-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>

        <div className="mt-16 grid gap-x-10 gap-y-10 md:grid-cols-3">
          {POINTS.map((point, i) => {
            const Icon = point.icon;
            return (
              <Reveal key={point.title} delay={i * 0.08}>
                <div className="border-t border-line pt-6">
                  <Icon size={22} strokeWidth={2} className="text-pine" />
                  <h3 className="mt-4 font-semibold text-ink">{point.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-2">{point.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <p className="mt-14 inline-flex flex-wrap items-center gap-2 text-[0.9375rem] text-ink-2">
            <LockKeyhole size={16} className="text-pine" />
            Read the full model — key hierarchy, recovery, and threat table:
            <a
              href="https://github.com/kingjethro999/renv/blob/main/docs/security-model.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-pine underline decoration-pine/40 underline-offset-4 transition-colors hover:text-pine-strong"
            >
              docs/security-model.md
              <ArrowRight size={14} strokeWidth={2.5} />
            </a>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
