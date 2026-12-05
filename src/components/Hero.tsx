import { RepoPreview } from "./RepoPreview";
import { CopyCommand } from "./CopyCommand";
import { Reveal } from "./Reveal";

const INSTALL =
  "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh";

export function Hero() {
  return (
    <section id="product" className="border-b border-line">
      <div className="mx-auto w-full max-w-6xl px-4 pt-16 pb-16 sm:px-6 lg:pt-24 lg:pb-20">
        <div className="max-w-3xl">
          <Reveal>
            <h1 className="display text-[clamp(2.75rem,6vw,4.5rem)] font-semibold text-ink">
              GitHub, for your environment variables.
            </h1>
          </Reveal>
          <Reveal delay={0.06}>
            <p className="lede mt-5 max-w-xl text-lg leading-relaxed text-ink-2">
              Stop pasting production secrets into chat. Renv keeps them
              encrypted on your device, versioned like code, and shared only
              with the people you grant — even we cannot read them.
            </p>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <a
                href="/login"
                className="press inline-flex items-center rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-85"
              >
                Create your first repository
              </a>
              <a
                href="#security"
                className="press inline-flex items-center rounded-md border border-line-strong bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                Read the security model
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-8 max-w-2xl">
              <CopyCommand command={INSTALL} />
              <p className="tnum mt-2.5 font-mono text-xs text-ink-3">
                macOS · Linux · Windows — install.sh / install.ps1 from GitHub
                Releases
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.24}>
            <p className="mt-8 text-sm text-ink-3">
              Zero-knowledge encryption{" "}
              <span aria-hidden="true" className="mx-1.5 text-line-strong">|</span>{" "}
              Branches &amp; pull requests{" "}
              <span aria-hidden="true" className="mx-1.5 text-line-strong">|</span>{" "}
              CLI and agent skill
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1} y={20}>
          <div className="mt-14 lg:mt-16">
            <RepoPreview />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
