"use client";

import { useEffect, useRef } from "react";

/**
 * Char-staggered heading reveal in the hero's typing language.
 * Words stay intact (no mid-word line breaks); characters cascade once
 * when the heading first enters. Visible by default — the animation
 * only dresses entry, so no-JS and captures always show the text.
 * Reduced motion renders plain text.
 */
export function SplitHeading({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          el.classList.add("split-in");
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const words = text.split(" ");
  let charIndex = 0;

  return (
    <span ref={ref} aria-label={text} className="inline">
      {words.map((word, wi) => {
        const chars = Array.from(word).map((ch) => {
          const delay = charIndex * 0.016;
          charIndex += 1;
          return (
            <span
              key={charIndex}
              aria-hidden="true"
              className="split-char inline-block"
              style={{ animationDelay: `${delay}s` }}
            >
              {ch}
            </span>
          );
        });
        return (
          <span key={wi} aria-hidden="true">
            <span className="inline-block whitespace-nowrap">{chars}</span>
            {wi < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </span>
  );
}
