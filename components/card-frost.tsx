"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";

type FrostCorner = "bottom-right" | "top-right" | "bottom-left" | "top-left";

interface CardFrostProps {
  corner?: FrostCorner;
  seed?: number;
  intensity?: "subtle" | "medium";
  className?: string;
}

/** Seeded PRNG in [0, 1) so frost patterns remain deterministic per card. */
function makeRng(seed: number) {
  let state = (Math.floor(seed * 9973) + 1337) % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 48271) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export const CardFrost = ({
  corner = "bottom-right",
  seed = 1,
  intensity = "medium",
  className = "",
}: CardFrostProps) => {
  const isSeasonal = useSeasonalTheme();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isSeasonal) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const parent = canvas.parentElement;
      const rect = parent?.getBoundingClientRect() ?? canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 20 || h < 20) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const mult = intensity === "subtle" ? 0.65 : 1.0;
      const cx = corner.endsWith("right") ? w : 0;
      const cy = corner.startsWith("bottom") ? h : 0;
      const dirX = corner.endsWith("right") ? -1 : 1;
      const dirY = corner.startsWith("bottom") ? -1 : 1;

      const reach = Math.min(Math.max(w, h) * 0.34, 148);
      const rand = makeRng(seed + corner.length * 13);

      // 1. Soft translucent frost haze concentrated tight in the corner
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, reach);
      if (isDark) {
        grad.addColorStop(0, `rgba(232, 242, 255, ${(0.22 * mult).toFixed(3)})`);
        grad.addColorStop(0.32, `rgba(215, 232, 250, ${(0.1 * mult).toFixed(3)})`);
        grad.addColorStop(0.7, `rgba(200, 224, 248, ${(0.03 * mult).toFixed(3)})`);
        grad.addColorStop(1, "rgba(200, 224, 248, 0)");
      } else {
        grad.addColorStop(0, `rgba(176, 214, 245, ${(0.34 * mult).toFixed(3)})`);
        grad.addColorStop(0.36, `rgba(204, 231, 250, ${(0.17 * mult).toFixed(3)})`);
        grad.addColorStop(0.74, `rgba(225, 241, 255, ${(0.05 * mult).toFixed(3)})`);
        grad.addColorStop(1, "rgba(225, 241, 255, 0)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 2. Dense frosted ice-powder stipple fading smoothly from the corner
      const grainCount = intensity === "subtle" ? 260 : 420;
      for (let i = 0; i < grainCount; i++) {
        const edgeBias = rand();
        let px: number;
        let py: number;
        let falloff: number;

        if (edgeBias < 0.35) {
          // Hug the horizontal corner edge closely
          const u = Math.pow(rand(), 1.45);
          const v = Math.pow(rand(), 2.4);
          px = cx + dirX * u * reach * 1.05;
          py = cy + dirY * v * reach * 0.42;
          falloff = (1 - u * 0.8) * (1 - v * 0.9);
        } else {
          // Radial frosted cloud from corner
          const u = Math.pow(rand(), 1.25);
          const theta = (rand() - 0.5) * 1.48 + Math.atan2(dirY, dirX);
          const dist = u * reach * 0.95;
          px = cx + Math.cos(theta) * dist;
          py = cy + Math.sin(theta) * dist;
          falloff = 1 - u;
        }

        const radius = 0.3 + rand() * 0.65;
        const alpha = falloff * (0.1 + rand() * 0.28) * mult;
        ctx.fillStyle = isDark
          ? `rgba(242, 248, 255, ${alpha.toFixed(3)})`
          : `rgba(105, 152, 194, ${(alpha * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Ultra-fine hairline ice scratches & feathery corner crystal veins
      const drawFeather = (
        ox: number,
        oy: number,
        angle: number,
        length: number,
        widthPx: number,
        alpha: number,
        depth: number,
      ) => {
        if (length < 3.5 || depth > 2) return;
        const ex = ox + Math.cos(angle) * length;
        const ey = oy + Math.sin(angle) * length;

        ctx.strokeStyle = isDark
          ? `rgba(242, 248, 255, ${(alpha * mult).toFixed(3)})`
          : `rgba(98, 146, 188, ${(alpha * 0.95 * mult).toFixed(3)})`;
        ctx.lineWidth = widthPx;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        const subCount = depth === 0 ? 3 : 1;
        for (let s = 0; s < subCount; s++) {
          const frac = 0.3 + s * 0.26 + rand() * 0.1;
          const bx = ox + Math.cos(angle) * length * frac;
          const by = oy + Math.sin(angle) * length * frac;
          const sign = s % 2 === 0 ? 1 : -1;
          const spread = (0.44 + rand() * 0.34) * sign;
          drawFeather(
            bx,
            by,
            angle + spread,
            length * (0.34 + rand() * 0.15) * (1 - frac * 0.35),
            Math.max(0.24, widthPx * 0.65),
            alpha * 0.78,
            depth + 1,
          );
        }
      };

      const spineCount = intensity === "subtle" ? 16 : 24;
      const baseAngle = Math.atan2(dirY, dirX);

      for (let i = 0; i < spineCount; i++) {
        const edgeRoll = rand();
        let ox = cx;
        let oy = cy;
        let angle = baseAngle + (rand() - 0.5) * 1.25;

        if (edgeRoll < 0.5) {
          ox = cx + dirX * (rand() * Math.min(w * 0.24, 90));
          oy = cy;
          angle = baseAngle + (rand() - 0.5) * 0.92;
        } else if (edgeRoll < 0.78) {
          ox = cx;
          oy = cy + dirY * (rand() * Math.min(h * 0.25, 65));
          angle = baseAngle + (rand() - 0.5) * 0.92;
        }

        const len = (14 + rand() * 34) * (reach / 140);
        const alpha = 0.11 + rand() * 0.17;
        drawFeather(ox, oy, angle, len, 0.45, alpha, 0);
      }
    };

    draw();
    const ro = new ResizeObserver(draw);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, [isSeasonal, isDark, corner, seed, intensity]);

  if (!isSeasonal) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 h-full w-full rounded-[inherit] ${className}`}
    />
  );
};
