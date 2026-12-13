"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Purpose-built horizontal encrypted packet stream connecting the 4 security
 * stages (Your device -> Wrapped keys -> Ciphertext store -> Teammate device).
 */
export function CryptoFlowCanvas({
  activeStage,
  className,
}: {
  activeStage: number;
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

    const packets = [0, 0.25, 0.5, 0.75];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const midY = height / 2;
      const pad = 28;
      const span = Math.max(1, width - pad * 2);

      // Base dashed rail
      ctx.save();
      ctx.strokeStyle = "rgba(161, 161, 170, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(pad, midY);
      ctx.lineTo(width - pad, midY);
      ctx.stroke();
      ctx.restore();

      // Active stage segment highlight
      const stageFrac = Math.min(1, Math.max(0, activeStage / 3));
      ctx.strokeStyle = "rgba(14, 91, 58, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, midY);
      ctx.lineTo(pad + span * stageFrac, midY);
      ctx.stroke();

      // 4 stage anchors
      for (let i = 0; i < 4; i++) {
        const x = pad + (span * i) / 3;
        const active = i <= activeStage;
        ctx.fillStyle = active ? "#0e5b3a" : "#d4d4d8";
        ctx.beginPath();
        ctx.arc(x, midY, active ? 5 : 4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduceMotion) {
        for (let i = 0; i < packets.length; i++) {
          packets[i] = (packets[i]! + 0.0028) % 1;
          const x = pad + span * packets[i]!;
          const isCipher = packets[i]! > 0.25 && packets[i]! < 0.85;
          ctx.fillStyle = isCipher ? "#0e5b3a" : "#09090b";
          ctx.beginPath();
          ctx.arc(x, midY, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = () => {
      if (reduceMotion || document.hidden || !isIntersecting) {
        rafId = null;
        return;
      }
      draw();
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduceMotion) {
        draw();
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
      draw();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        if (isIntersecting) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeStage]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("h-10 w-full", className)}
    />
  );
}
