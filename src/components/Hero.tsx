"use client";

import { useRouter } from "next/navigation";
import { UnlimitedDesignHero } from "./ui/unlimited-design-hero";

/**
 * Renv hero: char-typed headline with live repository showcase and
 * integration marquee as inline pills, typewriter status badge, and
 * interactive WebGL waves tuned to ink, sage, and pine.
 */
export function Hero() {
  const router = useRouter();

  return (
    <UnlimitedDesignHero
      statusText="Public beta, MIT licensed on GitHub"
      headlineTopLeft="Environment"
      headlineTopRight="variables,"
      headlineBottomLeft="encrypted"
      headlineBottomRight="end to end."
      subtitleLine1="Renv encrypts your configuration on your device,"
      subtitleLine2="versioned, reviewed, and synced to every teammate."
      ctaText="Create repository"
      trustedText="Zero-knowledge by architecture"
      onCtaClick={() => router.push("/login")}
    />
  );
}
