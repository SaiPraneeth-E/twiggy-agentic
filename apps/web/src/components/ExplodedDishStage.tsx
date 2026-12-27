"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { DISH_SCENES, type DishSceneConfig } from "@/lib/dishScenes";
import { GenieOrb } from "@/components/GenieOrb";
import type { ProjectedAnchor } from "@/components/Dish3DCanvas";

// Lazy-load real-time WebGL Three.js canvas on client only (zero SSR hydration mismatch)
const Dish3DCanvas = dynamic(
  () => import("@/components/Dish3DCanvas").then((m) => m.Dish3DCanvas),
  { ssr: false }
);

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getExplosionFactor(p: number): number {
  if (p < 0.14) return 0;
  if (p < 0.44) return easeInOutCubic((p - 0.14) / 0.3);
  if (p < 0.68) return 1;
  if (p < 0.87) return 1 - easeInOutCubic((p - 0.68) / 0.19);
  return 0;
}

function getStageIndex(p: number): number {
  if (p < 0.15) return 0;
  if (p < 0.46) return 1;
  if (p < 0.68) return 2;
  if (p < 0.87) return 3;
  return 4;
}

const STAGE_NAMES = ["HERO", "EXPLODE", "MACRO", "REASSEMBLE", "REVEAL"];

interface ExplodedDishStageProps {
  initialDishId?: DishSceneConfig["id"];
}

export function ExplodedDishStage({ initialDishId = "biryani" }: ExplodedDishStageProps) {
  const [selectedId, setSelectedId] = useState<DishSceneConfig["id"]>(initialDishId);
  const [progress, setProgress] = useState(0);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [anchors, setAnchors] = useState<Record<string, ProjectedAnchor>>({});
  const [stageSize, setStageSize] = useState({ w: 1280, h: 720 });
  const [isMobile, setIsMobile] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const scene = useMemo(
    () => DISH_SCENES.find((s) => s.id === selectedId) || DISH_SCENES[0],
    [selectedId]
  );

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.45,
  });

  useMotionValueEvent(smoothProgress, "change", (val) => {
    setProgress(val);
  });

  useEffect(() => {
    const update = () => {
      const w = stageRef.current?.clientWidth || window.innerWidth;
      const h = stageRef.current?.clientHeight || window.innerHeight;
      setStageSize({ w, h });
      setIsMobile(window.innerWidth < 768);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (isMobile) return;
      setMouse({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [isMobile]);

  const handleAnchors = useCallback((list: ProjectedAnchor[]) => {
    const map: Record<string, ProjectedAnchor> = {};
    for (const a of list) map[a.id] = a;
    setAnchors(map);
  }, []);

  const handleSelectDish = (id: DishSceneConfig["id"]) => {
    if (id === selectedId) return;
    setSelectedId(id);
    setAnchors({});
    if (trackRef.current) {
      const top = trackRef.current.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const explode = getExplosionFactor(progress);
  const stageIdx = getStageIndex(progress);
  const macroFactor =
    progress >= 0.44 && progress <= 0.72
      ? Math.sin(clamp01((progress - 0.44) / 0.28) * Math.PI)
      : 0;
  const finalFactor = clamp01((progress - 0.85) / 0.12);
  const heroTextOpacity = 1 - clamp01((progress - 0.08) / 0.09);
  const labelVisibility =
    progress >= 0.2 && progress <= 0.76
      ? progress < 0.34
        ? (progress - 0.2) / 0.14
        : progress > 0.66
          ? 1 - (progress - 0.66) / 0.1
          : 1
      : 0;

  const macroIngredient = scene.ingredients.find((i) => i.macroFocus) || scene.ingredients[0];

  return (
    <section
      ref={trackRef}
      id="masterpiece"
      className="relative h-[440vh] w-full bg-[#1C0E19] text-[#FFF4E6]"
    >
      {/* Sticky full-viewport WebGL 3D stage */}
      <div
        ref={stageRef}
        className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden"
      >
        {/* Atmospheric dish-matched studio backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 68% 58% at 50% 48%, ${scene.glowColor} 0%, rgba(37, 19, 33, 0.94) 55%, #160A13 100%)`,
          }}
        />

        {/* Subtle Figma-style architectural grid rings behind 3D model */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 opacity-[0.14]"
          viewBox="0 0 640 640"
        >
          <circle cx="320" cy="320" r="190" fill="none" stroke="#FFD66B" strokeWidth="0.7" strokeDasharray="3 7" />
          <circle cx="320" cy="320" r="270" fill="none" stroke="#FFF4E6" strokeWidth="0.6" />
          <line x1="320" y1="20" x2="320" y2="620" stroke="#FFF4E6" strokeWidth="0.4" opacity="0.5" />
          <line x1="20" y1="320" x2="620" y2="320" stroke="#FFF4E6" strokeWidth="0.4" opacity="0.5" />
        </svg>

        {/* Warm golden bloom on Final Reveal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] transition-opacity duration-500"
          style={{
            background: scene.accent,
            opacity: 0.08 + finalFactor * 0.2 + macroFactor * 0.08,
          }}
        />

        {/* REAL-TIME THREE.JS 3D PROCEDURAL DISH MODEL */}
        <div className="absolute inset-0 z-10">
          <Dish3DCanvas
            sceneConfig={scene}
            progress={progress}
            explode={explode}
            macroFactor={macroFactor}
            finalFactor={finalFactor}
            pointer={mouse}
            onAnchors={handleAnchors}
          />
        </div>

        {/* LIVE 3D-TO-2D PROJECTED FIGMA-LEVEL SVG LEADER LINES */}
        {!isMobile && labelVisibility > 0.04 && (
          <svg
            aria-hidden="true"
            width={stageSize.w}
            height={stageSize.h}
            viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
            className="pointer-events-none absolute inset-0 z-20"
            style={{ opacity: labelVisibility }}
          >
            {scene.ingredients.map((ing, idx) => {
              const anchor = anchors[ing.id];
              if (!anchor || !anchor.visible) return null;
              const isLeft = ing.callout.side === "left";
              const labelX = isLeft ? Math.max(220, stageSize.w * 0.2) : Math.min(stageSize.w - 220, stageSize.w * 0.8);
              const labelY = (ing.callout.topPct / 100) * stageSize.h;
              const elbowX = isLeft ? anchor.x - 28 : anchor.x + 28;
              const seqOpacity = clamp01((labelVisibility - idx * 0.08) * 2.2);

              return (
                <g key={ing.id} style={{ opacity: seqOpacity }}>
                  {/* Sharp elbowed Figma annotation path */}
                  <polyline
                    points={`${anchor.x},${anchor.y} ${elbowX},${labelY} ${labelX},${labelY}`}
                    fill="none"
                    stroke={ing.accent}
                    strokeWidth="1.25"
                    opacity="0.78"
                  />
                  {/* Pulsing anchor reticle right on the 3D mesh */}
                  <circle cx={anchor.x} cy={anchor.y} r="8" fill="none" stroke={ing.accent} strokeWidth="1" opacity="0.45" />
                  <circle cx={anchor.x} cy={anchor.y} r="3.5" fill={ing.accent} />
                  <circle cx={labelX} cy={labelY} r="2.2" fill={ing.accent} />
                </g>
              );
            })}
          </svg>
        )}

        {/* Crisp Sequential Editorial Callout Cards (Desktop) */}
        {!isMobile && labelVisibility > 0.04 && (
          <div className="pointer-events-none absolute inset-0 z-30">
            {scene.ingredients.map((ing, idx) => {
              const seqOpacity = clamp01((labelVisibility - idx * 0.08) * 2.2);
              const isLeft = ing.callout.side === "left";
              return (
                <div
                  key={ing.id}
                  className={`absolute max-w-[205px] rounded-xl border border-[#FFF4E6]/12 bg-[#251321]/68 px-3 py-2 backdrop-blur-md transition-transform duration-300 ${
                    isLeft ? "text-right" : "text-left"
                  }`}
                  style={{
                    left: isLeft ? "max(24px, 3vw)" : undefined,
                    right: !isLeft ? "max(24px, 3vw)" : undefined,
                    top: `${ing.callout.topPct}%`,
                    opacity: seqOpacity,
                    transform: `translateY(calc(-50% + ${(1 - seqOpacity) * 8}px))`,
                  }}
                >
                  <p
                    className="font-space text-[10px] font-bold tracking-[0.18em] uppercase"
                    style={{ color: ing.accent }}
                  >
                    {ing.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#FFF4E6]/82">{ing.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Top bar meta */}
        <div className="pointer-events-none absolute left-5 right-5 top-20 z-30 flex items-center justify-between sm:left-8 sm:right-8">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: scene.accent, boxShadow: `0 0 12px ${scene.accent}` }}
            />
            <span className="font-space text-[10px] font-bold tracking-[0.2em] text-[#FFF4E6]/80 uppercase">
              Real-Time 3D · {scene.shortName} · {scene.motionLabel}
            </span>
          </div>
          <span className="hidden rounded-full border border-[#FFF4E6]/18 bg-[#251321]/65 px-3 py-1 font-space text-[10px] font-bold tracking-[0.18em] text-[#FFD66B] uppercase backdrop-blur sm:inline-flex">
            {STAGE_NAMES[stageIdx]} · {Math.round(progress * 100)}%
          </span>
        </div>

        {/* Left vertical scroll stage rail */}
        <div className="pointer-events-none absolute left-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 xl:flex">
          {STAGE_NAMES.map((name, i) => (
            <div key={name} className="flex items-center gap-2.5">
              <span
                className="h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: i === stageIdx ? 22 : 6,
                  backgroundColor: i === stageIdx ? scene.accent : "rgba(255,244,230,0.28)",
                }}
              />
              <span
                className={`font-space text-[9px] font-bold tracking-[0.2em] ${
                  i === stageIdx ? "text-[#FFD66B]" : "text-[#FFF4E6]/40"
                }`}
              >
                {name}
              </span>
            </div>
          ))}
        </div>

        {/* Stage 1 Hero Headline */}
        <div
          className="pointer-events-none absolute inset-x-0 top-[11%] z-20 px-5 text-center transition-opacity duration-200"
          style={{
            opacity: heroTextOpacity,
            transform: `translateY(${(1 - heroTextOpacity) * -28}px)`,
          }}
        >
          <p className="font-space text-[11px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Interactive 3D · {scene.name}
          </p>
          <h1 className="font-editorial mx-auto mt-1.5 max-w-4xl text-[clamp(2.6rem,6.5vw,5.4rem)] leading-[0.92] text-[#FFF4E6]">
            Not just food. <span className="italic text-[#FFD66B]">A masterpiece.</span>
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-xs text-[#FFF4E6]/75 sm:text-sm">
            Every layer has a story. Move your cursor to tilt · scroll to explode in 3D.
          </p>
        </div>

        {/* Stage 3 Macro Detail Caption */}
        {macroFactor > 0.15 && (
          <div
            className="pointer-events-none absolute bottom-[18%] left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#FFD66B]/45 bg-[#251321]/85 px-5 py-2.5 text-center backdrop-blur-md"
            style={{ opacity: macroFactor }}
          >
            <p className="font-space text-[10px] font-bold tracking-[0.2em] text-[#FFD66B] uppercase">
              Macro Detail · {macroIngredient.label}
            </p>
            <p className="mt-0.5 text-xs text-[#FFF4E6]/85">
              {macroIngredient.macroFocus?.caption || macroIngredient.description}
            </p>
          </div>
        )}

        {/* Mobile ingredient chips */}
        {isMobile && labelVisibility > 0.1 && (
          <div
            className="no-scrollbar pointer-events-none absolute bottom-[22%] left-0 right-0 z-30 flex gap-2 overflow-x-auto px-4"
            style={{ opacity: labelVisibility }}
          >
            {scene.ingredients.map((ing) => (
              <div
                key={ing.id}
                className="shrink-0 rounded-full border border-[#FFF4E6]/20 bg-[#251321]/85 px-3 py-1.5 backdrop-blur"
              >
                <p className="font-space text-[9px] font-bold tracking-wider uppercase" style={{ color: ing.accent }}>
                  {ing.label}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Stage 5 Final Reveal + CTAs */}
        <div
          className="absolute inset-x-0 bottom-[16%] z-30 px-5 text-center transition-all duration-300"
          style={{
            opacity: finalFactor,
            pointerEvents: finalFactor > 0.4 ? "auto" : "none",
            transform: `translateY(${(1 - finalFactor) * 26}px)`,
          }}
        >
          <p className="font-space text-[11px] font-bold tracking-[0.22em] text-[#FFD66B] uppercase">
            Reassembled to Perfection
          </p>
          <h2 className="font-editorial mx-auto mt-1 max-w-3xl text-[clamp(2rem,4.6vw,3.8rem)] leading-[0.98] text-[#FFF4E6]">
            All those little details.{" "}
            <span className="italic text-[#FF9D38]">One unforgettable bite.</span>
          </h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href={`/app?prompt=${encodeURIComponent(scene.prompt)}`}
              className="group inline-flex items-center gap-2 rounded-full bg-[#F04B32] px-7 py-3.5 font-space text-xs font-bold tracking-[0.14em] text-[#FFF4E6] uppercase shadow-[0_14px_34px_-10px_rgba(240,75,50,0.8)] transition hover:scale-105 hover:bg-[#ff5a40]"
            >
              Find Your Perfect Bite
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-full border border-[#FFF4E6]/35 bg-[#251321]/75 px-6 py-3.5 font-space text-xs font-bold tracking-[0.14em] text-[#FFF4E6] uppercase backdrop-blur hover:border-[#FFD66B]"
            >
              <Sparkles className="h-4 w-4 text-[#FFD66B]" />
              Chat With Genie
            </Link>
          </div>
        </div>

        {/* Scroll Hint (Stage 1) */}
        <div
          className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 text-center transition-opacity duration-200"
          style={{ opacity: heroTextOpacity }}
        >
          <p className="font-space text-[10px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Scroll to explore the magic ↓
          </p>
        </div>

        {/* Horizontal Interactive Dish Selector Dock */}
        <div className="absolute bottom-4 left-1/2 z-40 w-[94vw] max-w-3xl -translate-x-1/2">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto rounded-full border border-[#FFF4E6]/18 bg-[#251321]/82 p-1.5 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.75)] backdrop-blur-lg">
            <div className="hidden pl-2 pr-1 sm:block">
              <GenieOrb size="sm" state={stageIdx === 2 ? "thinking" : stageIdx === 4 ? "success" : "idle"} />
            </div>
            {DISH_SCENES.map((d) => {
              const active = d.id === selectedId;
              return (
                <button
                  key={d.id}
                  onClick={() => handleSelectDish(d.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-full px-2.5 py-1.5 transition-all ${
                    active
                      ? "bg-[#FFF4E6] text-[#251321] shadow-md"
                      : "text-[#FFF4E6]/75 hover:bg-[#FFF4E6]/10 hover:text-[#FFF4E6]"
                  }`}
                >
                  <img
                    src={d.thumb}
                    alt={d.shortName}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-white/25"
                  />
                  <span className="whitespace-nowrap pr-1 font-space text-[11px] font-bold tracking-wider uppercase">
                    {d.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
