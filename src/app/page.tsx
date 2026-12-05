import { Access } from "@/components/Access";
import { Marquee } from "@/components/Marquee";
import { SplitHeading } from "@/components/SplitHeading";
import { AgentSkill } from "@/components/AgentSkill";
import { Cli } from "@/components/Cli";
import { CopyCommand } from "@/components/CopyCommand";
import { Environments } from "@/components/Environments";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { GsapReveal } from "@/components/GsapReveal";
import { Hero } from "@/components/Hero";
import { Integrations } from "@/components/Integrations";
import { Nav } from "@/components/Nav";
import { Problem } from "@/components/Problem";
import { PullRequest } from "@/components/PullRequest";
import { RepoPreview } from "@/components/RepoPreview";
import { Security } from "@/components/Security";
import { Workflow } from "@/components/Workflow";

const INSTALL =
  "curl -fsSL https://raw.githubusercontent.com/kingjethro999/renv/main/install.sh | sh";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" className="flex-1">
        <Hero />

        <section id="product" aria-labelledby="product-heading" className="border-b border-line">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="product-heading" className="title text-2xl font-semibold text-ink"><SplitHeading text="The repository, live." /></h2>
                <p className="mt-1.5 text-sm text-ink-2">
                  Switch branches and environments. Values stay masked —
                  decryption happens on your device.
                </p>
              </div>
              <CopyCommand command={INSTALL} className="w-full sm:w-[440px]" />
            </div>
            <GsapReveal>
              <RepoPreview />
            </GsapReveal>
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
