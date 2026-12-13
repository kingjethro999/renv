"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * One-shot GSAP entrance that never traps elements invisible: elements already
 * in or above the viewport stay visible immediately; below-the-fold sections
 * rise and settle once on entry using exponential ease-out.
 */
export function GsapReveal({
  children,
  className,
  y = 20,
  delay = 0,
  scale = 1,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  delay?: number;
  scale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0.95, y, scale },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.65,
          delay,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 95%",
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [y, delay, scale]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
