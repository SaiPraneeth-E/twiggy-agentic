"use client";

import React, { useEffect, useRef, useState } from "react";

const TRAIL_FOODS = ["🌶️", "🍛", "🥟", "🍜", "🫓", "🥗", "🍋", "✨", "🍲", "🧁"];

interface Particle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  emoji: string;
}

/**
 * Ambient cursor-reactive food spotlight + subtle floating food particle trail.
 * Smooth, GPU-accelerated, respects prefers-reduced-motion, and can be toggled off anytime.
 */
export function FoodCursorCanvas({ enabled = true }: { enabled?: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [spot, setSpot] = useState<{ x: number; y: number; visible: boolean }>({
    x: -400,
    y: -400,
    visible: false,
  });
  const lastSpawnRef = useRef(0);
  const idRef = useRef(0);
  const lastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (!enabled) {
      setParticles([]);
      setSpot((s) => ({ ...s, visible: false }));
      return;
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const onMove = (e: MouseEvent) => {
      setSpot({ x: e.clientX, y: e.clientY, visible: true });
      if (reduced) return;

      const dist = Math.hypot(e.clientX - lastPosRef.current.x, e.clientY - lastPosRef.current.y);
      const now = performance.now();
      if (dist < 42 || now - lastSpawnRef.current < 90) return;

      lastPosRef.current = { x: e.clientX, y: e.clientY };
      lastSpawnRef.current = now;

      const id = ++idRef.current;
      const emoji = TRAIL_FOODS[id % TRAIL_FOODS.length];
      const dx = (Math.random() - 0.5) * 44;
      const dy = -26 - Math.random() * 28;
      const rot = (Math.random() - 0.5) * 32;

      setParticles((prev) => [...prev.slice(-14), { id, x: e.clientX, y: e.clientY, dx, dy, rot, emoji }]);
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== id));
      }, 980);
    };

    const onLeave = () => setSpot((s) => ({ ...s, visible: false }));

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      {/* Subtle warm radial aura following cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
        style={{
          opacity: spot.visible ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, rgba(249, 115, 22, 0.085), transparent 65%)`,
        }}
      />

      {/* Playful floating food trail particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="food-cursor-particle"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              "--dx": `${p.dx}px`,
              "--dy": `${p.dy}px`,
              "--r": `${p.rot}deg`,
            } as React.CSSProperties
          }
        >
          {p.emoji}
        </span>
      ))}
    </>
  );
}

/**
 * Interactive floating food constellation orbiting the Genie hero icon.
 * Responds smoothly to mouse position with subtle parallax depth.
 */
export function GenieFoodHeroOrbit() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 320));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 220));
      setOffset({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const orbitItems = [
    { emoji: "🍛", label: "Biryani", left: "10%", top: "18%", depth: 18, alt: false },
    { emoji: "🥟", label: "Street Food", right: "12%", top: "14%", depth: 24, alt: true },
    { emoji: "🌶️", label: "Spicy", left: "18%", bottom: "16%", depth: 14, alt: true },
    { emoji: "🍜", label: "Chinese", right: "18%", bottom: "18%", depth: 20, alt: false },
    { emoji: "🥗", label: "Jain & Fresh", left: "4%", top: "52%", depth: 12, alt: false },
    { emoji: "🍰", label: "Desserts", right: "5%", top: "50%", depth: 16, alt: true },
  ];

  return (
    <div ref={containerRef} className="relative mx-auto flex h-36 w-full max-w-md items-center justify-center">
      {/* Parallax food badges */}
      {orbitItems.map((item) => (
        <div
          key={item.label}
          className="pointer-events-none absolute hidden sm:block"
          style={{
            left: item.left,
            right: item.right,
            top: item.top,
            bottom: item.bottom,
            transform: `translate3d(${offset.x * item.depth}px, ${offset.y * item.depth}px, 0)`,
            transition: "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div
            className={`flex items-center gap-1 rounded-full border border-orange-100 bg-white/95 px-2.5 py-1 text-xs shadow-sm backdrop-blur ${
              item.alt ? "animate-genie-float-alt" : "animate-genie-float"
            }`}
          >
            <span className="text-base">{item.emoji}</span>
            <span className="text-[10px] font-semibold text-stone-600">{item.label}</span>
          </div>
        </div>
      ))}

      {/* Central glowing Genie AI Orb with rising steam wisps */}
      <div
        className="relative flex flex-col items-center"
        style={{
          transform: `translate3d(${offset.x * 6}px, ${offset.y * 6}px, 0)`,
          transition: "transform 0.2s ease-out",
        }}
      >
        <div className="pointer-events-none -mb-1 flex gap-1.5">
          <span className="animate-steam h-4 w-1 rounded-full bg-orange-300/70" style={{ animationDelay: "0s" }} />
          <span className="animate-steam h-5 w-1 rounded-full bg-amber-300/80" style={{ animationDelay: "0.7s" }} />
          <span className="animate-steam h-4 w-1 rounded-full bg-orange-300/70" style={{ animationDelay: "1.3s" }} />
        </div>
        <div className="animate-genie-orb flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 text-3xl text-white">
          🍲
        </div>
      </div>
    </div>
  );
}
