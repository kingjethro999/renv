"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Entrance reveal that is visible by default.
 *
 * Content always renders in its natural state. When the element first
 * enters the viewport, a one-shot CSS animation (`.reveal-in`) plays the
 * rise-and-fade once. Because the resting state is visible, no-JS,
 * pre-hydration, print, and screenshot captures all show the content.
 * Reduced motion disables the animation in CSS.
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
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setEntered(true);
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
    animationDelay: entered ? `${delay}s` : undefined,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={`${entered ? "reveal-in " : ""}${className ?? ""}`}
      style={style}
    >
      {children}
    </div>
  );
}
