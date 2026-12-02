"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";
import {
  SNOW_SHED_EVENT,
  emitSnowLand,
  type SnowShedDetail,
} from "@/utils/snowEvents";

interface ShedFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  flutterPhase: number;
  flutterSpeed: number;
}

export const SnowShedOverlay = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const isSeasonal = useSeasonalTheme();

  useEffect(() => {
    if (!isSeasonal) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    const flakes: ShedFlake[] = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      const snowRgb = isDark ? "244, 249, 255" : "148, 163, 184";
      const landThreshold = height - 24;

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.flutterPhase += f.flutterSpeed;
        f.vx *= 0.985;
        f.vy = Math.min(8.5, f.vy + 0.14);
        f.x += f.vx + Math.sin(f.flutterPhase) * 0.45;
        f.y += f.vy;

        if (f.y >= landThreshold) {
          emitSnowLand({ x: f.x, size: f.size });
          flakes.splice(i, 1);
          continue;
        }

        if (f.x < -20 || f.x > width + 20) {
          flakes.splice(i, 1);
          continue;
        }

        ctx.fillStyle = `rgba(${snowRgb}, ${f.opacity})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (flakes.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const handleShed = (event: Event) => {
      const detail = (event as CustomEvent<SnowShedDetail>).detail;
      if (!detail) return;

      const count = Math.min(28, Math.max(1, detail.count ?? 10));
      const baseVx = detail.vx ?? 0;
      const baseVy = detail.vy ?? 0.4;

      for (let i = 0; i < count; i++) {
        if (flakes.length >= 220) {
          flakes.shift();
        }
        const size = 1.4 + Math.random() * 2.8;
        flakes.push({
          x: detail.x + (Math.random() - 0.5) * detail.width,
          y: detail.y + (Math.random() - 0.5) * 4,
          vx: baseVx * (0.65 + Math.random() * 0.7) + (Math.random() - 0.5) * 1.4,
          vy: baseVy + Math.random() * 1.1,
          size,
          opacity: isDark
            ? 0.55 + Math.random() * 0.4
            : 0.5 + Math.random() * 0.35,
          flutterPhase: Math.random() * Math.PI * 2,
          flutterSpeed: 0.08 + Math.random() * 0.1,
        });
      }

      if (!rafId && flakes.length > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener(SNOW_SHED_EVENT, handleShed);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener(SNOW_SHED_EVENT, handleShed);
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [isSeasonal, isDark]);

  if (!isSeasonal) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
};
