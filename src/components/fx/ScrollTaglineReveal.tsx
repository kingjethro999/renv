"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Editorial word-by-word scroll-scrubbed reveal. Words begin muted and illuminate
 * sequentially in reading order as the section moves through the viewport.
 */
export function ScrollTaglineReveal({
  lines,
  accentWords = [],
  className,
}: {
  lines: string[];
  accentWords?: string[];
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const words = Array.from(root.querySelectorAll<HTMLElement>("[data-word]"));
    if (words.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { opacity: 0.42 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top 85%",
            end: "bottom 48%",
            scrub: 0.6,
          },
        }
      );
    }, root);

    return () => ctx.revert();
  }, [lines]);

  const accentSet = new Set(accentWords.map((w) => w.toLowerCase()));

  return (
    <div ref={rootRef} className={cn("space-y-2", className)}>
      {lines.map((line, lineIdx) => (
        <span key={lineIdx} className="block">
          {line.split(" ").map((word, wordIdx) => {
            const clean = word.replace(/[.,;:!?]/g, "").toLowerCase();
            const isAccent = accentSet.has(clean);
            return (
              <span key={`${lineIdx}-${wordIdx}`}>
                <span
                  data-word=""
                  className={cn(
                    "inline-block transition-colors duration-300",
                    isAccent ? "text-pine" : "text-ink"
                  )}
                >
                  {word}
                </span>
                {wordIdx < line.split(" ").length - 1 ? " " : ""}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}
