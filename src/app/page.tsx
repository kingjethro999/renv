import { Access } from "@/components/Access";
import { AgentSkill } from "@/components/AgentSkill";
import { Cli } from "@/components/Cli";
import { Environments } from "@/components/Environments";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { Integrations } from "@/components/Integrations";
import { Nav } from "@/components/Nav";
import { Problem } from "@/components/Problem";
import { PullRequest } from "@/components/PullRequest";
import { Security } from "@/components/Security";
import { Workflow } from "@/components/Workflow";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-pine focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" className="flex-1">
        <Hero />
        <Problem />
        <Workflow />
        <Environments />
        <PullRequest />
        <Access />
        <Security />
        <Cli />
        <Integrations />
        <AgentSkill />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
