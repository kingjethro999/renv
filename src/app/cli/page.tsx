import type { Metadata } from "next";
import pkg from "../../../package.json";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { CliArchitectureBand } from "@/components/cli/CliArchitectureBand";
import { CliCommandReference } from "@/components/cli/CliCommandReference";
import { CliHero } from "@/components/cli/CliHero";
import { CliInstallMatrix } from "@/components/cli/CliInstallMatrix";
import { CliRecipes } from "@/components/cli/CliRecipes";

export const metadata: Metadata = {
  title: "CLI",
  description:
    "Install and operate the zero-dependency Go renv CLI. Encrypt environment variables locally, manage branches and environments, and inject secrets into process RAM without writing plaintext files.",
};

export default function CliPage() {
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
        <CliHero version={pkg.version} />
        <CliInstallMatrix />
        <CliCommandReference />
        <CliArchitectureBand />
        <CliRecipes />
      </main>
      <Footer />
    </>
  );
}
