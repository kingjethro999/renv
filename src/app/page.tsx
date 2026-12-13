import { Access } from "@/components/Access";
import { AgentSkill } from "@/components/AgentSkill";
import { Cli } from "@/components/Cli";
import { CopyCommand } from "@/components/CopyCommand";
import { Environments } from "@/components/Environments";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { GsapReveal } from "@/components/GsapReveal";
import { Hero } from "@/components/Hero";
import { Integrations } from "@/components/Integrations";
import { Marquee } from "@/components/Marquee";
import { Nav } from "@/components/Nav";
import { Problem } from "@/components/Problem";
import { PullRequest } from "@/components/PullRequest";
import { RepoPreview } from "@/components/RepoPreview";
import { Security } from "@/components/Security";
import { SplitHeading } from "@/components/SplitHeading";
import { Workflow } from "@/components/Workflow";
import { ScrollTaglineReveal } from "@/components/fx/ScrollTaglineReveal";

const INSTALL =
  "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" className="flex-1">
        <Hero />

        <section
          id="product"
          aria-labelledby="product-heading"
          className="border-b border-line"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="product-heading"
                  className="title text-2xl font-semibold text-ink sm:text-3xl"
                >
                  <SplitHeading text="The repository, live." />
                </h2>
                <p className="mt-1.5 text-sm text-ink-2">
                  Switch branches, environments, and files. Decryption happens
                  on your device.
                </p>
              </div>
              <CopyCommand command={INSTALL} className="w-full sm:w-[440px]" />
            </div>
            <GsapReveal>
              <RepoPreview />
            </GsapReveal>
          </div>
        </section>

        <section
          aria-label="Core thesis"
          className="border-b border-line bg-canvas"
        >
          <div className="mx-auto w-full max-w-5xl px-4 py-24 sm:px-6 lg:py-36">
            <ScrollTaglineReveal
              lines={[
                "Configuration changes are code changes.",
                "Encrypt every value on your device,",
                "review diffs without exposing secrets,",
                "and pull the same state onto every machine.",
              ]}
              accentWords={["Encrypt", "review", "diffs", "every", "machine"]}
              className="title text-[clamp(1.85rem,4vw,3.15rem)] leading-[1.15] font-semibold text-ink"
            />
          </div>
        </section>

        <Problem />
        <Workflow />
        <Environments />
        <PullRequest />
        <Access />
        <Security />
        <Marquee />
        <Cli />
        <Integrations />
        <AgentSkill />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
