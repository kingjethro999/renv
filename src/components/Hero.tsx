"use client";

import { useRouter } from "next/navigation";
import { UnlimitedDesignHero } from "./ui/unlimited-design-hero";

/**
 * Renv hero (Direction A — Choreographed Type): char-typed headline with
 * the live repository showcase and integration marquee as inline pills,
 * typewriter status badge, WebGL waves retuned to ink/pine.
 * Positioning follows the category-claim pattern (cf. GitLab): name the
 * thing Renv is, not the product it replaces.
 */
export function Hero() {
  const router = useRouter();

  return (
    <UnlimitedDesignHero
      statusText="Public beta — MIT licensed on GitHub"
      headlineTopLeft="Environment"
      headlineTopRight="variables,"
      headlineBottomLeft="encrypted"
      headlineBottomRight="end to end."
      subtitleLine1="Renv stores your configuration encrypted on your device —"
      subtitleLine2="versioned, reviewed, and synced to every teammate."
      ctaText="Create repository"
      trustedText="Zero-knowledge by architecture"
      onCtaClick={() => router.push("/login")}
    />
  );
}
