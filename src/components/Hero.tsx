import { ArrowRight, GitBranch, GitPullRequest, Lock, ShieldCheck } from "lucide-react";
import { CopyCommand } from "./CopyCommand";
import { RepoPreview } from "./RepoPreview";
import { Reveal } from "./Reveal";

const INSTALL =
  "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh";

export function Hero() {
  return (
    <section id="product" className="relative overflow-hidden border-b border-line">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-5 pt-16 pb-20 sm:px-8 lg:grid-cols-[1fr_1.12fr] lg:pt-24 lg:pb-28">
        <div className="min-w-0">
          <Reveal>
            <h1 className="display text-[clamp(2.55rem,5vw,4.125rem)] font-bold text-ink">
              GitHub, for your{" "}
              <span className="text-pine">environment variables</span>.
            </h1>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="lede mt-6 max-w-[54ch] text-[1.125rem] leading-relaxed text-ink-2">
              Stop pasting production secrets into WhatsApp, Slack, and DMs.
              Renv keeps them encrypted on your device, versioned like code,
              and shared only with the people you grant access — even we
              cannot read them.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="/login"
                className="press inline-flex items-center gap-2 rounded-full bg-pine px-6 py-3.5 font-semibold text-white shadow-card transition-colors hover:bg-pine-strong"
              >
                Create your first repository
                <ArrowRight size={17} strokeWidth={2.25} />
              </a>
              <a
                href="#security"
                className="press inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-6 py-3.5 font-semibold text-ink transition-colors hover:border-pine hover:text-pine"
              >
                <ShieldCheck size={17} strokeWidth={2.25} />
                Security model
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-9 max-w-md">
              <p className="mb-2.5 text-[0.875rem] font-medium text-ink-3">
                Install the CLI (macOS, Linux, Windows)
              </p>
              <CopyCommand command={INSTALL} />
            </div>
          </Reveal>
          <Reveal delay={0.32}>
            <ul className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.875rem] font-medium text-ink-3">
              <li className="inline-flex items-center gap-1.5">
                <Lock size={14} className="text-pine" /> Zero-knowledge encryption
              </li>
              <li className="inline-flex items-center gap-1.5">
                <GitBranch size={14} className="text-pine" /> Branches &amp; environments
              </li>
              <li className="inline-flex items-center gap-1.5">
                <GitPullRequest size={14} className="text-pine" /> Reviewed changes
              </li>
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.12} y={32}>
          <RepoPreview />
        </Reveal>
      </div>
    </section>
  );
}
