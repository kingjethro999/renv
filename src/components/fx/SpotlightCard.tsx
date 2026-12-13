"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Interactive spotlight surface with pointer-tracked interior wash and border rim.
 * Spotlight overlay only activates on fine pointer devices via CSS hover media query.
 */
export function SpotlightCard({
  children,
  variant = "light",
  className,
}: {
  children: ReactNode;
  variant?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
      }}
      className={cn(
        "spotlight-card group relative overflow-hidden rounded-xl border transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        variant === "dark"
          ? "border-night-line bg-night-surface text-night-ink hover:border-night-ink-2/40"
          : "border-line bg-surface text-ink hover:border-line-strong",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="spotlight-glow pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300"
        style={{
          background:
            variant === "dark"
              ? "radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(52, 211, 153, 0.11), transparent 72%)"
              : "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(14, 91, 58, 0.065), transparent 72%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
