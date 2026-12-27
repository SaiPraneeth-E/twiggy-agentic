"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useSpring, AnimatePresence } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { DISH_SCENES, type DishSceneConfig, type IngredientLayer } from "@/lib/dishScenes";
import { GenieOrb } from "@/components/GenieOrb";

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Computes reversible explosion factor (0 = assembled, 1 = fully exploded)
 * across the 5 scroll stages:
 *   0.00-0.16: Stage 1 Hero (assembled)
 *   0.16-0.46: Stage 2 Explode outward + callout lines
 *   0.46-0.68: Stage 3 Hold exploded with macro zoom & sheen
 *   0.68-0.86: Stage 4 Reassemble smoothly back into hero dish
 *   0.86-1.00: Stage 5 Final warm reveal + Order CTAs
 */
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
  const [isMobile, setIsMobile] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);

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
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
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

  const handleSelectDish = (id: DishSceneConfig["id"]) => {
    if (id === selectedId) return;
    setSelectedId(id);
    // Smoothly reset scroll back to the start of the pinned stage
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

  // Motion-signature-specific main vessel camera math
  const vesselScale =
    (isMobile ? 0.84 : 1) *
    (1 - explode * 0.22 + macroFactor * 0.24 + finalFactor * 0.08);

  const vesselRotateY =
    scene.motionSignature === "fold-unfold"
      ? explode * 18 + mouse.x * 6
      : scene.motionSignature === "orbital-ring"
        ? progress * 38 + mouse.x * 8
        : mouse.x * 7 + (stageIdx === 4 ? 6 : 0);

  const vesselRotateX =
    scene.motionSignature === "vertical-layers"
      ? 14 * explode - mouse.y * 5
      : -mouse.y * 5;

  const macroIngredient = scene.ingredients.find((i) => i.macroFocus) || scene.ingredients[0];

  // Responsive offset multiplier so ingredients stay comfortably framed on mobile
  const spreadScale = isMobile ? 0.56 : 1.05;

  return (
    <section
      ref={trackRef}
      id="masterpiece"
      className="relative h-[440vh] w-full bg-[#1C0E19] text-[#FFF4E6]"
    >
      {/* Sticky full-viewport cinematic stage */}
      <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden">
        {/* Atmospheric dish-matched radial background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 68% 58% at 50% 48%, ${scene.glowColor} 0%, rgba(37, 19, 33, 0.92) 55%, #160A13 100%)`,
          }}
        />

        {/* Subtle warm spotlight halo bloom on final stage */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] transition-opacity duration-500"
          style={{
            background: scene.accent,
            opacity: 0.08 + finalFactor * 0.16 + macroFactor * 0.08,
          }}
        />

        {/* Ambient floating spice dust particles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 14 }).map((_, i) => {
            const x = (i * 7.7 + 4) % 94;
            const y = (i * 13.3 + 8) % 86;
            const driftY = (i % 2 === 0 ? -1 : 1) * (18 + (i % 4) * 14) * explode;
            return (
              <span
                key={i}
                className="absolute rounded-full"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${i % 3 === 0 ? 5 : 3}px`,
                  height: `${i % 3 === 0 ? 5 : 3}px`,
                  backgroundColor: i % 3 === 0 ? "#FFD66B" : i % 2 === 0 ? scene.accent : "#F04B32",
                  opacity: 0.25 + explode * 0.45,
                  transform: `translate3d(${mouse.x * (i % 5) * 4}px, ${driftY}px, 0)`,
                  transition: "transform 0.25s ease-out",
                }}
              />
            );
          })}
        </div>

        {/* Top compact progress indicator & dish meta */}
        <div className="absolute left-5 right-5 top-20 z-30 flex items-center justify-between sm:left-8 sm:right-8">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: scene.accent, boxShadow: `0 0 12px ${scene.accent}` }}
            />
            <span className="font-space text-[10px] font-bold tracking-[0.2em] text-[#FFF4E6]/75 uppercase">
              {scene.shortName} · {scene.motionLabel}
            </span>
          </div>
          <span className="hidden rounded-full border border-[#FFF4E6]/15 bg-[#251321]/60 px-3 py-1 font-space text-[10px] font-bold tracking-[0.18em] text-[#FFD66B] uppercase backdrop-blur sm:inline-flex">
            {STAGE_NAMES[stageIdx]} · {Math.round(progress * 100)}%
          </span>
        </div>

        {/* Left vertical stage rail (desktop) */}
        <div className="absolute left-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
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
                className={`font-space text-[9px] font-bold tracking-[0.2em] transition-opacity ${
                  i === stageIdx ? "text-[#FFD66B] opacity-100" : "text-[#FFF4E6]/40 opacity-60"
                }`}
              >
                {name}
              </span>
            </div>
          ))}
        </div>

        {/* ========== STAGE 1: HERO HEADLINE OVERLAY ========== */}
        <div
          className="pointer-events-none absolute inset-x-0 top-[13%] z-20 px-5 text-center transition-opacity duration-200"
          style={{
            opacity: heroTextOpacity,
            transform: `translateY(${(1 - heroTextOpacity) * -28}px)`,
          }}
        >
          <p className="font-space text-[11px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Twiggy Presents · {scene.name}
          </p>
          <h1 className="font-editorial mx-auto mt-2 max-w-4xl text-[clamp(2.8rem,7vw,5.8rem)] leading-[0.92] text-[#FFF4E6]">
            Not just food. <span className="italic text-[#FFD66B]">A masterpiece.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#FFF4E6]/75 sm:text-base">
            Every layer has a story. Every bite has a little magic.
          </p>
        </div>

        {/* ========== CENTRAL 3D PERSPECTIVE DISH STAGE ========== */}
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-[74vh] w-full max-w-6xl items-center justify-center"
            style={{ perspective: "1400px" }}
          >
            {/* Thin animated SVG callout leader lines (visible in Exploded / Macro stages) */}
            {!isMobile && labelVisibility > 0.05 && (
              <svg
                viewBox="0 0 1000 600"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                style={{ opacity: labelVisibility }}
              >
                {scene.ingredients.map((ing, idx) => {
                  const endX = 500 + ing.explode.x * spreadScale * explode * 0.9;
                  const endY = 300 + ing.explode.y * spreadScale * explode * 0.78;
                  const labelX = ing.callout.side === "left" ? 215 : 785;
                  const labelY = (ing.callout.topPct / 100) * 600;
                  const seqOpacity = clamp01((labelVisibility - idx * 0.08) * 2.2);
                  return (
                    <g key={ing.id} style={{ opacity: seqOpacity }}>
                      <line
                        x1={labelX}
                        y1={labelY}
                        x2={endX}
                        y2={endY}
                        stroke={ing.accent}
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                        opacity="0.7"
                      />
                      <circle cx={endX} cy={endY} r="4.5" fill={ing.accent} />
                      <circle cx={labelX} cy={labelY} r="2.5" fill={ing.accent} />
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Sequential Editorial Ingredient Callout Labels (Desktop) */}
            {!isMobile && labelVisibility > 0.05 && (
              <div className="pointer-events-none absolute inset-0 z-30">
                {scene.ingredients.map((ing, idx) => {
                  const seqOpacity = clamp01((labelVisibility - idx * 0.08) * 2.2);
                  return (
                    <div
                      key={ing.id}
                      className={`absolute max-w-[200px] transition-transform duration-300 ${
                        ing.callout.side === "left" ? "left-4 text-right xl:left-8" : "right-4 text-left xl:right-8"
                      }`}
                      style={{
                        top: `${ing.callout.topPct}%`,
                        opacity: seqOpacity,
                        transform: `translateY(calc(-50% + ${(1 - seqOpacity) * 10}px))`,
                      }}
                    >
                      <p
                        className="font-space text-[10px] font-bold tracking-[0.2em] uppercase"
                        style={{ color: ing.accent }}
                      >
                        {ing.label}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-[#FFF4E6]/80">{ing.description}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Main 3D Transform Wrapper */}
            <div
              className="relative flex items-center justify-center"
              style={{
                transformStyle: "preserve-3d",
                transform: `scale(${vesselScale}) rotateX(${vesselRotateX}deg) rotateY(${vesselRotateY}deg)`,
                transition: "transform 0.14s linear",
              }}
            >
              {/* Layered rising steam above assembled dish */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 flex -translate-x-1/2 gap-5"
                style={{ opacity: (1 - explode * 0.5) * (0.65 + finalFactor * 0.35) }}
              >
                <span className="animate-steam-wisp h-20 w-3 rounded-full bg-[#FFF4E6]/25 blur-[6px]" />
                <span
                  className="animate-steam-wisp h-24 w-4 rounded-full bg-[#FFD66B]/22 blur-[8px]"
                  style={{ animationDelay: "0.7s" }}
                />
                <span
                  className="animate-steam-wisp h-16 w-3 rounded-full bg-[#FFF4E6]/20 blur-[6px]"
                  style={{ animationDelay: "1.4s" }}
                />
              </div>

              {/* Ground contact shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 left-1/2 h-16 w-[380px] -translate-x-1/2 rounded-full bg-black/65 blur-2xl"
                style={{
                  transform: `translateX(-50%) scale(${0.85 + explode * 0.25})`,
                  opacity: 0.7 - explode * 0.25,
                }}
              />

              {/* Complete Hero Dish Vessel (occupies ~55-62% viewport height when assembled) */}
              <div
                className="relative h-[300px] w-[300px] overflow-hidden rounded-full border-2 border-[#FFD66B]/25 shadow-[0_40px_90px_-20px_rgba(0,0,0,0.85)] sm:h-[380px] sm:w-[380px] lg:h-[420px] lg:w-[420px]"
                style={{
                  opacity: 1 - explode * 0.62,
                  transform: `translateZ(-20px) scale(${1 - explode * 0.14})`,
                  filter: `brightness(${1 + finalFactor * 0.08}) contrast(${1 + macroFactor * 0.06})`,
                }}
              >
                <img
                  src={scene.image}
                  alt={scene.name}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20" />
              </div>

              {/* Independently Animated 3D Exploding Ingredient Layers */}
              {scene.ingredients.map((ing: IngredientLayer, idx) => {
                const spinBonus =
                  scene.motionSignature === "orbital-ring" ? explode * 22 * (idx % 2 === 0 ? 1 : -1) : 0;
                const tx = ing.explode.x * spreadScale * explode;
                const ty = ing.explode.y * spreadScale * explode;
                const tz = ing.explode.z * explode;
                const rx = (ing.explode.rotateX ?? 0) * explode;
                const ry = (ing.explode.rotateY ?? 0) * explode + spinBonus;
                const rz = (ing.explode.rotateZ ?? 0) * explode;
                const sc = 0.75 + ((ing.explode.scale ?? 1) - 0.75) * explode;
                const sz = (ing.size ?? 140) * (isMobile ? 0.66 : 1);

                // Special translucent liquid droplets for Pani Puri / spicy drizzle
                if (ing.kind === "droplet") {
                  return (
                    <div
                      key={ing.id}
                      className="pointer-events-none absolute flex items-center justify-center rounded-full shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
                      style={{
                        width: `${sz}px`,
                        height: `${sz}px`,
                        opacity: explode,
                        background: `radial-gradient(circle at 30% 25%, #FFFFFF 0%, ${ing.accent} 48%, rgba(37,19,33,0.9) 100%)`,
                        boxShadow: `0 0 34px ${ing.accent}66, inset 0 -10px 20px rgba(0,0,0,0.35)`,
                        transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc})`,
                      }}
                    >
                      <span className="h-[26%] w-[32%] -translate-x-2 -translate-y-3 rounded-full bg-white/60 blur-[2px]" />
                    </div>
                  );
                }

                // Spice-ring / herb / bowl / slice / core all display real photorealistic cropped dish textures
                return (
                  <div
                    key={ing.id}
                    className={`pointer-events-none absolute overflow-hidden shadow-[0_26px_55px_-12px_rgba(0,0,0,0.75)] ${
                      ing.kind === "bowl" || ing.kind === "spice-ring"
                        ? "rounded-full border-2 border-[#FFD66B]/45"
                        : ing.kind === "shell-top"
                          ? "rounded-[48%_48%_22%_22%] border border-[#FFD66B]/35"
                          : "rounded-[2rem] border border-[#FFF4E6]/30"
                    }`}
                    style={{
                      width: `${sz}px`,
                      height: `${ing.kind === "dish-slice" ? sz * 0.72 : sz}px`,
                      opacity: explode > 0.02 ? Math.min(1, explode * 1.18) : 0,
                      transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc})`,
                    }}
                  >
                    <img
                      src={ing.image || scene.image}
                      alt={ing.label}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: ing.cropPosition || "50% 50%" }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(135deg, ${ing.accent}22 0%, transparent 60%, rgba(22,10,19,0.35) 100%)`,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Stage 3: Extreme Macro Focus Reticle & Caption */}
            {macroFactor > 0.15 && (
              <div
                className="pointer-events-none absolute bottom-[18%] left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#FFD66B]/40 bg-[#251321]/85 px-5 py-2.5 text-center backdrop-blur-md"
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

            {/* Mobile Ingredient Chips during Explode stage */}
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
          </motion.div>
        </AnimatePresence>

        {/* ========== STAGE 5: FINAL REVEAL & ORDER CTAs ========== */}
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
          <h2 className="font-editorial mx-auto mt-1 max-w-3xl text-[clamp(2rem,4.8vw,3.8rem)] leading-[0.98] text-[#FFF4E6]">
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

        {/* Scroll Hint (Stage 1 only) */}
        <div
          className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 text-center transition-opacity duration-200"
          style={{ opacity: heroTextOpacity }}
        >
          <p className="font-space text-[10px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Scroll to explore the magic ↓
          </p>
        </div>

        {/* ========== HORIZONTAL INTERACTIVE DISH SELECTOR DOCK ========== */}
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
