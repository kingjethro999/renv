import type { CSSProperties, ReactNode } from "react";

/**
 * Scroll reveal scrubbed to the reader's scroll position.
 *
 * Server-rendered and visible by default: the CSS animation (see
 * `.reveal` in globals.css) only dresses the entry, so no-JS,
 * pre-hydration, print, and full-page captures all show the content.
 * Reduced motion disables the effect in CSS. `delay` staggers the
 * entry range; `y` is the travel distance in px.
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
  const start = Math.min(24, Math.round(delay * 100));
  const style = {
    "--reveal-y": `${y}px`,
    animationRange: `entry ${start}% entry ${start + 42}%`,
  } as CSSProperties;

  return (
    <div className={`reveal ${className ?? ""}`} style={style}>
      {children}
    </div>
  );
}
