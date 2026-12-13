"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

interface PulsePacket {
  from: number;
  to: number;
  progress: number;
  speed: number;
}

/**
 * Interactive 2D cryptographic lattice with drifting nodes, proximity hairlines,
 * subtle pointer attraction/repulsion, and occasional encrypted packet pulses.
 * Caps DPR at 2, pauses offscreen/hidden, and draws one static frame when
 * prefers-reduced-motion is active.
 */
export function CipherParticleField({
  theme = "dark",
  density = 46,
  className,
}: {
  theme?: "dark" | "light";
  density?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    let isIntersecting = true;
    let pointerX = -9999;
    let pointerY = -9999;

    let nodes: ParticleNode[] = [];
    const pulses: PulsePacket[] = [];

    const seedNodes = () => {
      const targetCount = width < 640 ? Math.min(26, density) : density;
      nodes = Array.from({ length: targetCount }, (_, i) => {
        const rx = ((i * 73 + 19) % 100) / 100;
        const ry = ((i * 41 + 53) % 100) / 100;
        return {
          x: rx * width,
          y: ry * height,
          vx: (((i * 17) % 10) - 4.5) * 0.045,
          vy: (((i * 29) % 10) - 4.5) * 0.045,
          radius: i % 5 === 0 ? 2.1 : 1.3,
          phase: i * 0.7,
        };
      });
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (nodes.length === 0) {
        seedNodes();
      } else {
        for (const n of nodes) {
          n.x = Math.min(width, Math.max(0, n.x));
          n.y = Math.min(height, Math.max(0, n.y));
        }
      }
    };

    const draw = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);
      const linkDist = width < 640 ? 115 : 145;

      const nodeFill =
        theme === "dark" ? "rgba(161, 161, 170, 0.42)" : "rgba(63, 63, 70, 0.25)";
      const accentFill =
        theme === "dark" ? "rgba(52, 211, 153, 0.72)" : "rgba(14, 91, 58, 0.55)";

      if (!reduceMotion) {
        for (const n of nodes) {
          if (pointerX > -5000) {
            const dx = n.x - pointerX;
            const dy = n.y - pointerY;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < 130) {
              const force = ((130 - dist) / 130) * 0.14;
              n.x += (dx / dist) * force;
              n.y += (dy / dist) * force;
            }
          }
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 0 || n.x > width) {
            n.vx *= -1;
            n.x = Math.min(width, Math.max(0, n.x));
          }
          if (n.y < 0 || n.y > height) {
            n.vy *= -1;
            n.y = Math.min(height, Math.max(0, n.y));
          }
        }
      }

      const activeEdges: Array<[number, number, number]> = [];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]!;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < linkDist) {
            const alpha = (1 - d / linkDist) * (theme === "dark" ? 0.16 : 0.11);
            ctx.strokeStyle =
              theme === "dark"
                ? `rgba(143, 168, 150, ${alpha.toFixed(3)})`
                : `rgba(14, 91, 58, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            if (activeEdges.length < 48) {
              activeEdges.push([i, j, d]);
            }
          }
        }
      }

      if (!reduceMotion && activeEdges.length > 0 && pulses.length < 4 && Math.random() < 0.03) {
        const pick = activeEdges[Math.floor(Math.random() * activeEdges.length)]!;
        pulses.push({
          from: pick[0],
          to: pick[1],
          progress: 0,
          speed: 0.016 + Math.random() * 0.014,
        });
      }

      for (let k = pulses.length - 1; k >= 0; k--) {
        const pulse = pulses[k]!;
        pulse.progress += pulse.speed;
        if (pulse.progress >= 1) {
          pulses.splice(k, 1);
          continue;
        }
        const a = nodes[pulse.from];
        const b = nodes[pulse.to];
        if (!a || !b) continue;
        const px = a.x + (b.x - a.x) * pulse.progress;
        const py = a.y + (b.y - a.y) * pulse.progress;
        ctx.fillStyle = accentFill;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]!;
        const glow = 0.65 + 0.35 * Math.sin(timeSec * 1.4 + n.phase);
        ctx.fillStyle = i % 6 === 0 ? accentFill : nodeFill;
        ctx.globalAlpha = glow;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (reduceMotion || document.hidden || !isIntersecting) {
        rafId = null;
        return;
      }
      draw(now * 0.001);
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduceMotion) {
        draw(0);
        return;
      }
      if (!document.hidden && isIntersecting && rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (reduceMotion || !isIntersecting) draw(0);
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        if (isIntersecting) start();
        else stop();
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const parent = canvas.parentElement;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };
    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    if (parent && !reduceMotion) {
      parent.addEventListener("pointermove", onPointerMove);
      parent.addEventListener("pointerleave", onPointerLeave);
    }

    resize();
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (parent && !reduceMotion) {
        parent.removeEventListener("pointermove", onPointerMove);
        parent.removeEventListener("pointerleave", onPointerLeave);
      }
    };
  }, [theme, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full",
        className
      )}
    />
  );
}
