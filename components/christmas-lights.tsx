"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

interface RopeNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  restX: number;
  restY: number;
  anchorWeight: number;
}

interface BulbState {
  nodeIdx: number;
  color: string;
  alpha: number;
  jitterX: number;
  calmFrames: number;
  glitchFrames: number;
}

const BULB_COLORS = ["#f59e0b", "#ef4444", "#10b981", "#fb923c"];
const NODE_SPACING = 24;
const NODES_PER_SPAN = 9; // ~216px between top anchor points
const BULB_STEP = 3; // ~72px between bulbs

function buildStrand(width: number): { nodes: RopeNode[]; bulbs: BulbState[] } {
  const count = Math.max(4, Math.ceil(width / NODE_SPACING) + 1);
  const nodes: RopeNode[] = [];
  const bulbs: BulbState[] = [];

  for (let i = 0; i < count; i++) {
    const x = Math.min(width, i * NODE_SPACING);
    const spanIndex = i % NODES_PER_SPAN;
    const t = spanIndex / NODES_PER_SPAN;
    // Gentle catenary swag (~13px droop at mid-span, 2px at anchor)
    const swag = Math.sin(t * Math.PI) * 12;
    const restY = 2 + swag;
    const isAnchor = spanIndex === 0 || i === count - 1;

    nodes.push({
      x,
      y: restY,
      vx: 0,
      vy: 0,
      restX: x,
      restY,
      anchorWeight: isAnchor ? 0.32 : 0.045,
    });

    if (i > 0 && i < count - 1 && i % BULB_STEP === 1) {
      bulbs.push({
        nodeIdx: i,
        color: BULB_COLORS[bulbs.length % BULB_COLORS.length],
        alpha: 1,
        jitterX: 0,
        calmFrames: 30 + Math.floor(Math.random() * 140),
        glitchFrames: 0,
      });
    }
  }

  return { nodes, bulbs };
}

export const ChristmasLights = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    const height = 176;
    let rafId = 0;
    let { nodes, bulbs } = buildStrand(width);

    let dragIdx = -1;
    let isHoveringWire = false;
    let pointerX = -1000;
    let pointerY = -1000;
    let prevPointerX = -1000;
    let prevPointerY = -1000;

    const setCursor = (mode: "" | "grab" | "grabbing") => {
      if (document.body.style.cursor !== mode) {
        document.body.style.cursor = mode;
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ({ nodes, bulbs } = buildStrand(width));
    };

    const findNearestNode = (lx: number, ly: number, maxDist: number): number => {
      let bestIdx = -1;
      let bestDistSq = maxDist * maxDist;
      for (let i = 0; i < nodes.length; i++) {
        const dx = nodes[i].x - lx;
        const dy = nodes[i].y + 4 - ly;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const stepPhysics = () => {
      const len = nodes.length;
      if (len < 2) return;

      // Apply neighbor tension + elastic rest springs
      for (let i = 0; i < len; i++) {
        if (i === dragIdx) continue;
        const n = nodes[i];

        // Rest-curve & anchor spring
        n.vx += (n.restX - n.x) * n.anchorWeight;
        n.vy += (n.restY - n.y) * n.anchorWeight;

        // Neighbor coupling
        if (i > 0) {
          const prev = nodes[i - 1];
          n.vx += (prev.x + NODE_SPACING - n.x) * 0.24;
          n.vy += (prev.y - n.y) * 0.24;
        }
        if (i < len - 1) {
          const next = nodes[i + 1];
          n.vx += (next.x - NODE_SPACING - n.x) * 0.24;
          n.vy += (next.y - n.y) * 0.24;
        }
      }

      // Integrate with damping
      for (let i = 0; i < len; i++) {
        const n = nodes[i];
        if (i === dragIdx) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        n.vx *= 0.88;
        n.vy *= 0.88;
        n.x += n.vx;
        n.y = Math.max(1, Math.min(height - 20, n.y + n.vy));
      }

      // Pin endpoints horizontally to viewport edges
      nodes[0].x = 0;
      nodes[len - 1].x = width;

      // Update glitch-flicker state machine for each bulb
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        const node = nodes[b.nodeIdx];
        const speed = Math.hypot(node.vx, node.vy);

        // Swing agitation triggers an immediate electric flicker burst
        if (speed > 2.2 && b.glitchFrames === 0 && Math.random() < 0.35) {
          b.glitchFrames = 8 + Math.floor(Math.random() * 10);
        }

        if (b.glitchFrames > 0) {
          b.glitchFrames -= 1;
          if (b.glitchFrames % 3 === 0) {
            b.alpha = Math.random() < 0.55 ? 0.14 : 0.96;
            b.jitterX = (Math.random() - 0.5) * 1.4;
          }
          if (b.glitchFrames === 0) {
            b.alpha = 1;
            b.jitterX = 0;
            b.calmFrames = 65 + Math.floor(Math.random() * 165);
          }
        } else {
          b.calmFrames -= 1;
          b.alpha = 1;
          b.jitterX = 0;
          if (b.calmFrames <= 0) {
            b.glitchFrames = 6 + Math.floor(Math.random() * 13);
          }
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (nodes.length < 2) return;

      // Draw draped wire smoothly through node midpoints
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 0; i < nodes.length - 1; i++) {
        const n0 = nodes[i];
        const n1 = nodes[i + 1];
        ctx.quadraticCurveTo(n0.x, n0.y, (n0.x + n1.x) * 0.5, (n0.y + n1.y) * 0.5);
      }
      ctx.lineTo(nodes[nodes.length - 1].x, nodes[nodes.length - 1].y);
      ctx.strokeStyle = isDark
        ? "rgba(115, 115, 115, 0.58)"
        : "rgba(163, 163, 163, 0.62)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Draw sockets, halos, and electric glitching bulbs
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        const n = nodes[b.nodeIdx];
        const prev = nodes[Math.max(0, b.nodeIdx - 1)];
        const next = nodes[Math.min(nodes.length - 1, b.nodeIdx + 1)];
        const angle = Math.max(
          -0.55,
          Math.min(0.55, Math.atan2(next.y - prev.y, next.x - prev.x) * 0.55),
        );

        ctx.save();
        ctx.translate(n.x + b.jitterX, n.y);
        ctx.rotate(angle);
        ctx.globalAlpha = b.alpha;

        // Socket
        ctx.fillStyle = isDark
          ? "rgba(163, 163, 163, 0.78)"
          : "rgba(115, 115, 115, 0.75)";
        ctx.fillRect(-1.5, 0, 3, 2.5);

        // Soft halo glow
        ctx.save();
        ctx.globalAlpha = b.alpha * (isDark ? 0.28 : 0.22);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(0, 5.2, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Bulb glass
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(0, 5.2, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Specular highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
        ctx.beginPath();
        ctx.arc(-0.65, 4.45, 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    };

    const tick = () => {
      if (dragIdx !== -1 && pointerX > -500) {
        const n = nodes[dragIdx];
        const targetX = Math.max(12, Math.min(width - 12, pointerX));
        const targetY = Math.max(2, Math.min(142, pointerY));
        n.x += (targetX - n.x) * 0.55;
        n.y += (targetY - n.y) * 0.55;
      }

      stepPhysics();
      draw();
      rafId = requestAnimationFrame(tick);
    };

    const getLocalCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        lx: e.clientX - rect.left,
        ly: e.clientY - rect.top,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const { lx, ly } = getLocalCoords(e);
      const dx = prevPointerX > -500 ? lx - prevPointerX : 0;
      const dy = prevPointerY > -500 ? ly - prevPointerY : 0;
      prevPointerX = lx;
      prevPointerY = ly;
      pointerX = lx;
      pointerY = ly;

      if (dragIdx !== -1) {
        setCursor("grabbing");
        return;
      }

      if (ly < 0 || ly > height) {
        if (isHoveringWire) {
          isHoveringWire = false;
          setCursor("");
        }
        return;
      }

      const nearIdx = findNearestNode(lx, ly, 26);
      isHoveringWire = nearIdx !== -1;
      setCursor(isHoveringWire ? "grab" : "");

      // Gentle brush ripple when sweeping cursor across wire
      if (nearIdx !== -1 && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)) {
        for (let offset = -2; offset <= 2; offset++) {
          const idx = nearIdx + offset;
          if (idx <= 0 || idx >= nodes.length - 1) continue;
          const weight = 1 - Math.abs(offset) * 0.28;
          nodes[idx].vx += Math.max(-6, Math.min(6, dx * 0.16)) * weight;
          nodes[idx].vy += Math.max(-6, Math.min(6, dy * 0.18)) * weight;
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const { lx, ly } = getLocalCoords(e);
      if (ly < 0 || ly > height) return;

      const idx = findNearestNode(lx, ly, 26);
      if (idx > 0 && idx < nodes.length - 1) {
        dragIdx = idx;
        pointerX = lx;
        pointerY = ly;
        setCursor("grabbing");
        e.preventDefault();
      }
    };

    const handlePointerUp = () => {
      if (dragIdx !== -1) {
        dragIdx = -1;
        setCursor(isHoveringWire ? "grab" : "");
      }
    };

    resize();

    if (prefersReducedMotion) {
      const handleStaticResize = () => {
        resize();
        draw();
      };
      draw();
      window.addEventListener("resize", handleStaticResize);
      return () => {
        setCursor("");
        window.removeEventListener("resize", handleStaticResize);
      };
    }

    rafId = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      setCursor("");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-full h-44 w-full"
    />
  );
};
