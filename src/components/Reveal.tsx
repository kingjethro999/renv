"use client";

import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";

/**
 * Entrance reveal that is visible by default.
 *
 * Content always renders in its natural state. Before first paint we
 * measure the element: if it is already in view (the hero), it never
 * animates. If it starts below the fold, a one-shot CSS animation
 * (`.reveal-in`) plays the rise-and-fade when it first enters.
 * No-JS, pre-hydration, print, and captures therefore always show
 * content. Reduced motion disables the animation in CSS.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          el.classList.add("reveal-in");
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style = {
    "--reveal-y": `${y}px`,
    animationDelay: `${delay}s`,
  } as CSSProperties;

  return (
    <div ref={ref} className={`min-w-0 ${className ?? ""}`} style={style}>
      {children}
    </div>
  );
}
