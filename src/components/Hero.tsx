"use client";

import { useRouter } from "next/navigation";
import { UnlimitedDesignHero } from "./ui/unlimited-design-hero";

/**
 * Renv hero (Direction A — Choreographed Type): char-typed headline with
 * the live repository showcase and integration marquee as inline pills,
 * typewriter status badge, WebGL waves retuned to ink/pine.
 */
export function Hero() {
  const router = useRouter();

  return (
    <UnlimitedDesignHero
      statusText="Public beta — encrypted on your device"
      headlineTopLeft="GitHub,"
      headlineTopRight="for your"
      headlineBottomLeft="environment"
      headlineBottomRight="variables."
      subtitleLine1="Stop pasting production secrets into chat."
      subtitleLine2="Versioned, reviewed, encrypted on your device."
      ctaText="Create your first repository"
      trustedText="Zero-knowledge by architecture"
      onCtaClick={() => router.push("/login")}
    />
  );
}
