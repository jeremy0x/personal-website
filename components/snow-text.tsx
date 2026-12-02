"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { emitSnowShed } from "@/utils/snowEvents";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";

interface SnowTextProps {
  text: string;
  isSeasonal?: boolean;
  className?: string;
}

const PAD_TOP = 18;
const COL_STEP = 2;

export const SnowText = ({
  text,
  isSeasonal,
  className = "",
}: SnowTextProps) => {
  const seasonalDefault = useSeasonalTheme();
  const active = isSeasonal ?? seasonalDefault;
  const containerRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let disposed = false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let topY = new Float32Array(0);
    let maxSnow = new Float32Array(0);
    let snowDepth = new Float32Array(0);
    let prevMouseX = -1000;
    let shedCooldown = 0;
    let nextAutoShed = 90 + Math.floor(Math.random() * 110);

    const buildSurface = () => {
      if (disposed) return;
      const cRect = container.getBoundingClientRect();
      if (cRect.width < 10 || cRect.height < 10) return;

      width = cRect.width;
      height = cRect.height + PAD_TOP;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = Math.ceil(width);
      off.height = Math.ceil(height);
      const offCtx = off.getContext("2d");
      if (!offCtx) return;

      const letterSpans = container.querySelectorAll<HTMLElement>("[data-letter]");
      if (letterSpans.length === 0) return;

      const rootFontSize = parseFloat(getComputedStyle(container).fontSize) || 64;

      letterSpans.forEach((span) => {
        const raw = span.textContent || "";
        if (!raw.trim()) return;
        const sRect = span.getBoundingClientRect();
        const style = getComputedStyle(span);
        const fontSize = parseFloat(style.fontSize) || rootFontSize;
        const glyph =
          style.textTransform === "uppercase"
            ? raw.toUpperCase()
            : style.textTransform === "lowercase"
              ? raw.toLowerCase()
              : raw;

        offCtx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        offCtx.fillStyle = "#ffffff";
        offCtx.textAlign = "left";
        offCtx.textBaseline = "alphabetic";

        const metrics = offCtx.measureText(glyph);
        const ascent =
          metrics.fontBoundingBoxAscent !== undefined
            ? metrics.fontBoundingBoxAscent
            : fontSize * 0.78;
        const descent =
          metrics.fontBoundingBoxDescent !== undefined
            ? metrics.fontBoundingBoxDescent
            : fontSize * 0.22;

        const left = sRect.left - cRect.left;
        const top = sRect.top - cRect.top + PAD_TOP;
        const baselineY = top + (sRect.height + ascent - descent) * 0.5;

        offCtx.fillText(glyph, left, baselineY);
      });

      const img = offCtx.getImageData(0, 0, off.width, off.height).data;
      const cols = Math.max(2, Math.floor(width / COL_STEP) + 1);
      topY = new Float32Array(cols);
      maxSnow = new Float32Array(cols);
      snowDepth = new Float32Array(cols);

      for (let c = 0; c < cols; c++) {
        const px = Math.min(off.width - 1, Math.round(c * COL_STEP));
        let found = -1;
        for (let py = 0; py < off.height; py++) {
          const alpha = img[(py * off.width + px) * 4 + 3];
          if (alpha > 95) {
            found = py;
            break;
          }
        }
        topY[c] = found;
      }

      const peakSnow = Math.max(4, Math.min(10, rootFontSize * 0.085));
      for (let c = 0; c < cols; c++) {
        if (topY[c] < 0) {
          maxSnow[c] = 0;
          snowDepth[c] = 0;
          continue;
        }

        let leftDist = 0;
        while (
          leftDist < 6 &&
          c - leftDist - 1 >= 0 &&
          topY[c - leftDist - 1] >= 0 &&
          Math.abs(topY[c - leftDist - 1] - topY[c - leftDist]) <= 4
        ) {
          leftDist++;
        }

        let rightDist = 0;
        while (
          rightDist < 6 &&
          c + rightDist + 1 < cols &&
          topY[c + rightDist + 1] >= 0 &&
          Math.abs(topY[c + rightDist + 1] - topY[c + rightDist]) <= 4
        ) {
          rightDist++;
        }

        const edgeDist = Math.min(leftDist, rightDist);
        const edgeFactor = Math.min(1, (edgeDist + 0.35) / 3.5);

        const prevY = c > 0 && topY[c - 1] >= 0 ? topY[c - 1] : topY[c];
        const nextY =
          c + 1 < cols && topY[c + 1] >= 0 ? topY[c + 1] : topY[c];
        const slope = Math.abs(nextY - prevY) / (2 * COL_STEP);
        const slopeFactor = Math.max(0, 1 - slope * 1.15);

        const lump =
          0.86 + 0.14 * Math.sin(c * 0.45) * Math.cos(c * 0.21);
        maxSnow[c] = peakSnow * edgeFactor * slopeFactor * lump;
        snowDepth[c] = maxSnow[c] * 0.8;
      }
    };

    const drawSnowOnGlyphs = () => {
      ctx.clearRect(0, 0, width, height);
      const cols = topY.length;
      if (cols < 2) return;

      let c = 0;
      while (c < cols) {
        if (topY[c] < 0 || snowDepth[c] <= 0.35) {
          c++;
          continue;
        }

        const start = c;
        let end = c;
        while (
          end + 1 < cols &&
          topY[end + 1] >= 0 &&
          snowDepth[end + 1] > 0.35 &&
          Math.abs(topY[end + 1] - topY[end]) <= 4.5
        ) {
          end++;
        }

        if (end - start >= 2) {
          ctx.beginPath();
          const startX = start * COL_STEP;
          const startBottom = topY[start] + 1.5;
          ctx.moveTo(startX, startBottom);

          for (let i = start; i <= end; i++) {
            const x = i * COL_STEP;
            const y = topY[i] + 1.5 - snowDepth[i];
            if (i === start) {
              ctx.lineTo(x, y);
            } else {
              const px = (i - 1) * COL_STEP;
              const py = topY[i - 1] + 1.5 - snowDepth[i - 1];
              ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
            }
          }

          const endX = end * COL_STEP;
          const endTop = topY[end] + 1.5 - snowDepth[end];
          ctx.lineTo(endX, endTop);
          ctx.lineTo(endX, topY[end] + 1.5);

          for (let i = end; i >= start; i--) {
            ctx.lineTo(i * COL_STEP, topY[i] + 1.5);
          }
          ctx.closePath();

          const segTopY = topY[start] - 8;
          const grad = ctx.createLinearGradient(0, segTopY, 0, startBottom + 2);
          if (isDark) {
            grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
            grad.addColorStop(0.65, "rgba(224, 242, 254, 0.94)");
            grad.addColorStop(1, "rgba(186, 230, 253, 0.85)");
          } else {
            grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
            grad.addColorStop(0.6, "rgba(224, 242, 254, 0.96)");
            grad.addColorStop(1, "rgba(186, 230, 253, 0.92)");
          }

          ctx.fillStyle = grad;
          ctx.fill();

          if (!isDark) {
            ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }

        c = end + 1;
      }
    };

    const shedChunkAt = (centerCol: number, vx: number, count: number) => {
      if (centerCol < 0 || centerCol >= topY.length || topY[centerCol] < 0) {
        return;
      }
      const cRect = container.getBoundingClientRect();
      const screenX = cRect.left + centerCol * COL_STEP;
      const screenY = cRect.top - PAD_TOP + topY[centerCol];

      for (let offset = -4; offset <= 4; offset++) {
        const idx = centerCol + offset;
        if (idx < 0 || idx >= snowDepth.length) continue;
        const factor = 1 - Math.abs(offset) / 5;
        snowDepth[idx] = Math.max(0.4, snowDepth[idx] * (1 - 0.72 * factor));
      }

      emitSnowShed({
        x: screenX,
        y: screenY,
        width: 14,
        vx,
        vy: 0.35,
        count,
      });
    };

    const tick = () => {
      if (disposed) return;

      for (let c = 0; c < snowDepth.length; c++) {
        if (snowDepth[c] < maxSnow[c]) {
          snowDepth[c] = Math.min(maxSnow[c], snowDepth[c] + 0.016);
        }
      }

      if (shedCooldown > 0) shedCooldown--;

      nextAutoShed--;
      if (nextAutoShed <= 0) {
        nextAutoShed = 130 + Math.floor(Math.random() * 140);
        const candidates: number[] = [];
        for (let c = 0; c < snowDepth.length; c++) {
          if (snowDepth[c] > 3) candidates.push(c);
        }
        if (candidates.length > 0) {
          const pick =
            candidates[Math.floor(Math.random() * candidates.length)];
          shedChunkAt(pick, (Math.random() - 0.5) * 0.6, 5);
        }
      }

      drawSnowOnGlyphs();
      rafId = requestAnimationFrame(tick);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (prefersReducedMotion || topY.length === 0) return;
      const cRect = container.getBoundingClientRect();
      if (
        e.clientX < cRect.left - 12 ||
        e.clientX > cRect.right + 12 ||
        e.clientY < cRect.top - PAD_TOP ||
        e.clientY > cRect.bottom
      ) {
        prevMouseX = -1000;
        return;
      }

      const lx = e.clientX - cRect.left;
      const ly = e.clientY - cRect.top + PAD_TOP;
      const vx =
        prevMouseX > -500
          ? Math.max(-4, Math.min(4, (lx - prevMouseX) * 0.25))
          : 0;
      prevMouseX = lx;

      const centerCol = Math.round(lx / COL_STEP);
      if (
        centerCol >= 0 &&
        centerCol < topY.length &&
        topY[centerCol] >= 0 &&
        Math.abs(ly - topY[centerCol]) < 34 &&
        snowDepth[centerCol] > 1.5 &&
        shedCooldown === 0
      ) {
        shedChunkAt(centerCol, vx, 7);
        shedCooldown = 10;
      }
    };

    const observer = new ResizeObserver(() => {
      buildSurface();
      if (prefersReducedMotion) drawSnowOnGlyphs();
    });
    observer.observe(container);

    const start = async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      if (disposed) return;
      buildSurface();
      drawSnowOnGlyphs();
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(tick);
        window.addEventListener("mousemove", handleMouseMove);
      }
    };

    start();

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, isDark, text]);

  const letters = Array.from(text);

  return (
    <span ref={containerRef} className="relative inline-block leading-none">
      <span className={`relative z-10 ${className}`}>
        {letters.map((letter, idx) => (
          <span key={idx} data-letter>
            {letter}
          </span>
        ))}
      </span>
      {active && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-[18px] z-20"
        />
      )}
    </span>
  );
};
