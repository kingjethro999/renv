"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const DEFAULT_GLYPHS = "01abcdef789xyz#$%*";

/**
 * Cryptographic scramble-to-plaintext reveal inspired by react-bits DecryptedText.
 * Preserves exact aria-label for screen readers and skips animation under
 * prefers-reduced-motion.
 */
export function DecryptedText({
  text,
  trigger = "view",
  durationMs = 460,
  scrambleChars = DEFAULT_GLYPHS,
  className,
}: {
  text: string;
  trigger?: "view" | "hover" | "mount" | "change";
  durationMs?: number;
  scrambleChars?: string;
  className?: string;
}) {
  const [rendered, setRendered] = useState(text);
  const [prevText, setPrevText] = useState(text);
  const elRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasPlayedRef = useRef(false);

  if (text !== prevText) {
    setPrevText(text);
    setRendered(text);
  }

  const play = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const start = performance.now();
    const chars = Array.from(text);

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const lockedCount = Math.floor(progress * chars.length);

      const next = chars
        .map((ch, idx) => {
          if (ch === " " || ch === "\n" || idx < lockedCount) {
            return ch;
          }
          const seed = Math.floor((now * 0.08 + idx * 7) % scrambleChars.length);
          return scrambleChars[seed] ?? ch;
        })
        .join("");

      setRendered(next);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setRendered(text);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [text, durationMs, scrambleChars]);

  useEffect(() => {
    if (trigger === "mount" || trigger === "change") {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        play();
      }
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    if (trigger === "view") {
      const el = elRef.current;
      if (!el || typeof IntersectionObserver === "undefined") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && !hasPlayedRef.current) {
            hasPlayedRef.current = true;
            play();
            observer.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      observer.observe(el);
      return () => {
        observer.disconnect();
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [trigger, play]);

  return (
    <span
      ref={elRef}
      aria-label={text}
      onMouseEnter={trigger === "hover" ? play : undefined}
      className={cn("inline", className)}
    >
      <span aria-hidden="true">{rendered}</span>
    </span>
  );
}
