"use client";

import React, { useEffect, useRef } from "react";

export type ArenaShape = "trophy" | "court" | "bracket";

interface Point {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  slotIndex: number;
}

const PALETTE = ["#ffc300", "#ffd84d", "#ffae00", "#ffffff", "#6dff9c"];

/**
 * Generates normalized (-1..1) target points for Gelavu story shapes:
 * - "trophy": Championship cup + handles + base + star crown
 * - "court": Multi-sport stadium pitch + center circle + 4 squad nodes
 * - "bracket": 4 -> 2 -> 1 tournament knockout bracket tree
 */
function buildShapePoints(shape: ArenaShape, count: number): Point[] {
  const pts: Point[] = [];

  if (shape === "trophy") {
    // Cup rim & bowl
    for (let i = 0; i < 36; i++) {
      const t = (i / 35) * Math.PI;
      pts.push({ x: Math.cos(t) * 0.42, y: -0.25 + Math.sin(t) * 0.42 });
    }
    // Top rim bar
    for (let i = 0; i < 16; i++) {
      pts.push({ x: -0.42 + (i / 15) * 0.84, y: -0.25 });
    }
    // Left & right handles
    for (let i = 0; i < 14; i++) {
      const t = (i / 13) * Math.PI - Math.PI / 2;
      pts.push({ x: -0.42 - Math.cos(t) * 0.22, y: -0.06 + Math.sin(t) * 0.18 });
      pts.push({ x: 0.42 + Math.cos(t) * 0.22, y: -0.06 + Math.sin(t) * 0.18 });
    }
    // Stem & pedestal base
    for (let i = 0; i < 10; i++) {
      pts.push({ x: 0, y: 0.18 + (i / 9) * 0.34 });
    }
    for (let i = 0; i < 18; i++) {
      pts.push({ x: -0.34 + (i / 17) * 0.68, y: 0.56 });
      pts.push({ x: -0.24 + (i / 17) * 0.48, y: 0.46 });
    }
    // Floating crown star above cup
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.14 : 0.06;
      pts.push({ x: Math.cos(a) * r, y: -0.58 + Math.sin(a) * r });
    }
  } else if (shape === "court") {
    // Outer arena rectangle
    for (let i = 0; i < 22; i++) {
      const t = -0.68 + (i / 21) * 1.36;
      pts.push({ x: t, y: -0.45 });
      pts.push({ x: t, y: 0.45 });
    }
    for (let i = 0; i < 14; i++) {
      const t = -0.45 + (i / 13) * 0.9;
      pts.push({ x: -0.68, y: t });
      pts.push({ x: 0.68, y: t });
      pts.push({ x: 0, y: t }); // Halfway line
    }
    // Center circle
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push({ x: Math.cos(a) * 0.22, y: Math.sin(a) * 0.22 });
    }
    // Squad player clusters on left & right halves
    const nodes = [
      { x: -0.42, y: -0.2 },
      { x: -0.42, y: 0.2 },
      { x: 0.42, y: -0.2 },
      { x: 0.42, y: 0.2 },
    ];
    nodes.forEach((n) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        pts.push({ x: n.x + Math.cos(a) * 0.06, y: n.y + Math.sin(a) * 0.06 });
      }
    });
  } else {
    // "bracket": 4-round knockout tree converging to champion
    const rows = [-0.52, -0.18, 0.18, 0.52];
    rows.forEach((y) => {
      for (let i = 0; i < 8; i++) {
        pts.push({ x: -0.68 + (i / 7) * 0.34, y });
      }
    });
    // Vertical connectors R1 -> R2
    [-0.35, 0.35].forEach((cy) => {
      for (let i = 0; i < 10; i++) {
        pts.push({ x: -0.34, y: cy - 0.17 + (i / 9) * 0.34 });
        pts.push({ x: -0.34 + (i / 9) * 0.32, y: cy });
      }
    });
    // Vertical connector R2 -> Final
    for (let i = 0; i < 14; i++) {
      pts.push({ x: -0.02, y: -0.35 + (i / 13) * 0.7 });
      pts.push({ x: -0.02 + (i / 13) * 0.42, y: 0 });
    }
    // Champion crown orb
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      pts.push({ x: 0.52 + Math.cos(a) * 0.14, y: Math.sin(a) * 0.14 });
    }
  }

  // Resample/wrap to match exact particle count
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    out.push(pts[i % pts.length]);
  }
  return out;
}

/**
 * Story-driven sports particle canvas:
 * - Morphs particles into Gelavu story shapes (Trophy, Arena Court, Bracket Tree).
 * - Mouse hover pulls nearby particles into a glowing orbital target reticle.
 * - Typing / interactions trigger energetic bursts.
 */
export function ArenaParticleCanvas({
  shape,
  pulseKey,
  className = "pointer-events-none absolute inset-0 h-full w-full",
}: {
  shape: ArenaShape;
  pulseKey: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstRef = useRef(0);
  const shapeRef = useRef<ArenaShape>(shape);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    shapeRef.current = shape;
    burstRef.current = Math.min(burstRef.current + 1, 3);
  }, [shape]);

  useEffect(() => {
    if (pulseKey > 0) {
      burstRef.current = Math.min(burstRef.current + 1, 4);
    }
  }, [pulseKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let tick = 0;

    const COUNT = 132;
    const particles: Particle[] = [];
    const shapeCache: Record<ArenaShape, Point[]> = {
      trophy: buildShapePoints("trophy", COUNT),
      court: buildShapePoints("court", COUNT),
      bracket: buildShapePoints("bracket", COUNT),
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      particles.length = 0;
      for (let i = 0; i < COUNT; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2,
          r: 1.5 + Math.random() * 2.1,
          color: PALETTE[i % PALETTE.length],
          alpha: 0.5 + Math.random() * 0.5,
          slotIndex: i,
        });
      }
    };

    resize();
    seed();

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", resize);

    const draw = () => {
      tick += 0.02;
      ctx.clearRect(0, 0, width, height);

      if (burstRef.current > 0) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const angle = Math.random() * Math.PI * 2;
          const kick = 1.8 + Math.random() * 2.2;
          p.vx += Math.cos(angle) * kick * 0.5;
          p.vy += Math.sin(angle) * kick * 0.5;
        }
        burstRef.current = Math.max(0, burstRef.current - 1);
      }

      const ptr = pointerRef.current;
      const targets = shapeCache[shapeRef.current];
      // Anchor the story sculpture in the left-showcase zone on desktop, or center on smaller screens
      const anchorX = width >= 1024 ? width * 0.28 : width * 0.5;
      const anchorY = height * 0.44;
      const scale = Math.min(width, height) * 0.26;

      const attracted: Particle[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const target = targets[i];

        if (!reducedMotion) {
          // 1. Base story-shape attraction (gentle breathing motion)
          const tx = anchorX + target.x * scale + Math.cos(tick + i * 0.3) * 3;
          const ty = anchorY + target.y * scale + Math.sin(tick * 1.1 + i * 0.2) * 3;
          p.vx += (tx - p.x) * 0.022;
          p.vy += (ty - p.y) * 0.022;

          // 2. Strong magnetic cursor override into a rotating star-reticle
          if (ptr.active) {
            const dx = ptr.x - p.x;
            const dy = ptr.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 220) {
              attracted.push(p);
              const isOuter = p.slotIndex % 2 === 0;
              const baseAngle =
                ((p.slotIndex % 16) / 16) * Math.PI * 2 + tick * (isOuter ? 1.2 : -1.6);
              const starR = (isOuter ? 78 : 40) * (1 + 0.18 * Math.cos(6 * baseAngle));
              const mx = ptr.x + Math.cos(baseAngle) * starR;
              const my = ptr.y + Math.sin(baseAngle) * starR;
              p.vx += (mx - p.x) * 0.065;
              p.vy += (my - p.y) * 0.065;
            }
          }

          p.vx *= 0.88;
          p.vy *= 0.88;
          p.x += p.vx;
          p.y += p.vy;
        }
      }

      // Connect nearby particles into crisp golden geometry
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 62) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(255, 195, 0, ${(1 - d / 62) * 0.34})`;
            ctx.stroke();
          }
        }
      }

      // Cursor radial glow & spokes
      if (ptr.active && attracted.length > 0) {
        const grad = ctx.createRadialGradient(ptr.x, ptr.y, 4, ptr.x, ptr.y, 110);
        grad.addColorStop(0, "rgba(255, 195, 0, 0.24)");
        grad.addColorStop(1, "rgba(255, 195, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 110, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < attracted.length; i++) {
          const p = attracted[i];
          const d = Math.hypot(ptr.x - p.x, ptr.y - p.y);
          if (d < 110) {
            ctx.beginPath();
            ctx.moveTo(ptr.x, ptr.y);
            ctx.lineTo(p.x, p.y);
            ctx.strokeStyle = `rgba(255, 195, 0, ${(1 - d / 110) * 0.38})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }
      }

      // Render glowing particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
