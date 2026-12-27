"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useSpring, AnimatePresence } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { DISH_SCENES, type DishSceneConfig, type IngredientLayer } from "@/lib/dishScenes";
import { MEDIA } from "@/lib/media";
import { GenieOrb } from "@/components/GenieOrb";

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function easeInOutQuart(t: number) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function getExplosionFactor(p: number): number {
  if (p < 0.12) return 0;
  if (p < 0.42) return easeInOutQuart((p - 0.12) / 0.3);
  if (p < 0.68) return 1;
  if (p < 0.86) return 1 - easeInOutQuart((p - 0.68) / 0.18);
  return 0;
}

function getStageIndex(p: number): number {
  if (p < 0.14) return 0;
  if (p < 0.44) return 1;
  if (p < 0.68) return 2;
  if (p < 0.86) return 3;
  return 4;
}

const STAGE_NAMES = ["HERO", "EXPLODE", "MACRO", "REASSEMBLE", "REVEAL"];

/**
 * Returns a seamless isolated dark-backdrop cutout when available so the food floats
 * borderlessly in space via mix-blend-lighten.
 */
function getIsolatedCutout(ing: IngredientLayer): string | null {
  if (ing.id === "rice" || ing.id === "saffron" || ing.id === "steamed-rice") return MEDIA.ingRice;
  if (
    ing.id === "herbs" ||
    ing.id === "coriander" ||
    ing.id === "curry-leaves" ||
    ing.id === "mint-water" ||
    ing.id === "poriyal"
  ) {
    return MEDIA.ingHerbs;
  }
  if (
    ing.id === "heart" ||
    ing.id === "paneer-core" ||
    ing.id === "potato" ||
    ing.id === "filling" ||
    ing.id === "chilli"
  ) {
    return MEDIA.ingPaneer;
  }
  return null;
}

function getElementPhoto(scene: DishSceneConfig, ing: IngredientLayer): string {
  if (ing.image) return ing.image;
  if (ing.id === "saffron") return MEDIA.dessert;
  if (ing.id === "chutney" || ing.id === "curd") return MEDIA.dosa;
  if (ing.id === "sambar" || ing.id === "rasam") return MEDIA.butterChicken;
  if (
    ing.id === "mint-chutney" ||
    ing.id === "mint-water" ||
    ing.id === "coriander" ||
    ing.id === "curry-leaves" ||
    ing.id === "poriyal"
  ) {
    return MEDIA.thali;
  }
  if (ing.id === "tamarind" || ing.id === "chilli" || ing.id === "pickle") return MEDIA.paneer;
  if (ing.id === "sev" || ing.id === "filling") return MEDIA.chaat;
  return scene.image;
}

interface ComputedSlot {
  x: number; // px offset from stage center
  y: number; // px offset from stage center
  side: "left" | "right" | "top";
  calloutY: number; // px offset from stage center for card
}

/**
 * Guarantees ZERO overlaps between:
 *  - Hero dish center plate
 *  - Every floating ingredient element
 *  - Left & right editorial callout cards
 *  - Bottom thumbnail dish selector dock
 *  - Top header / title bar
 */
function computeIngredientSlots(
  count: number,
  stageW: number,
  stageH: number,
  isMobile: boolean
): ComputedSlot[] {
  if (isMobile) {
    const r = Math.min(stageW * 0.36, stageH * 0.25, 142);
    return Array.from({ length: count }).map((_, i) => {
      const angle = -Math.PI / 2 + (i / count) * Math.PI * 2;
      return {
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r - 10,
        side: Math.cos(angle) < 0 ? "left" : "right",
        calloutY: Math.sin(angle) * r,
      };
    });
  }

  // Safe horizontal ring outside the hero plate AND well inside the outer callout cards
  const halfHero = 148;
  const maxAllowed = Math.max(245, stageW * 0.5 - 265); // leaves 205px card + 60px breathing gap
  const ringX = Math.min(290, Math.max(halfHero + 108, maxAllowed));
  const rowGap = Math.min(152, Math.max(126, stageH * 0.2));

  const leftSlots: ComputedSlot[] = [
    { x: -ringX + 18, y: -rowGap, side: "left", calloutY: -rowGap },
    { x: -ringX - 24, y: -6, side: "left", calloutY: -6 },
    { x: -ringX + 18, y: rowGap - 14, side: "left", calloutY: rowGap - 14 },
  ];
  const rightSlots: ComputedSlot[] = [
    { x: ringX - 18, y: -rowGap, side: "right", calloutY: -rowGap },
    { x: ringX + 24, y: -6, side: "right", calloutY: -6 },
    { x: ringX - 18, y: rowGap - 14, side: "right", calloutY: rowGap - 14 },
  ];
  const topSlot: ComputedSlot = {
    x: 0,
    y: -Math.min(210, stageH * 0.27),
    side: "top",
    calloutY: -Math.min(210, stageH * 0.27),
  };

  // Interleave left/right for balanced symmetry
  const ordered: ComputedSlot[] = [
    leftSlots[0],
    rightSlots[0],
    leftSlots[1],
    rightSlots[1],
    leftSlots[2],
    rightSlots[2],
    topSlot,
  ];
  return ordered.slice(0, count);
}

interface ExplodedDishStageProps {
  initialDishId?: DishSceneConfig["id"];
}

export function ExplodedDishStage({ initialDishId = "biryani" }: ExplodedDishStageProps) {
  const [selectedId, setSelectedId] = useState<DishSceneConfig["id"]>(initialDishId);
  const [progress, setProgress] = useState(0);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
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

  // Unified ultra-smooth spring curve — zero CSS transition fighting!
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 78,
    damping: 24,
    mass: 0.55,
    restDelta: 0.0005,
  });

  useMotionValueEvent(smoothProgress, "change", (val) => {
    setProgress(val);
  });

  useEffect(() => {
    const update = () => {
      setStageSize({
        w: stageRef.current?.clientWidth || window.innerWidth,
        h: stageRef.current?.clientHeight || window.innerHeight,
      });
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

  const handleSelectDish = (id: DishSceneConfig["id"]) => {
    if (id === selectedId) return;
    setSelectedId(id);
    if (trackRef.current) {
      const top = trackRef.current.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const slots = useMemo(
    () => computeIngredientSlots(scene.ingredients.length, stageSize.w, stageSize.h, isMobile),
    [scene.ingredients.length, stageSize.w, stageSize.h, isMobile]
  );

  const explode = getExplosionFactor(progress);
  const stageIdx = getStageIndex(progress);
  const macroFactor =
    progress >= 0.43 && progress <= 0.7
      ? Math.sin(clamp01((progress - 0.43) / 0.27) * Math.PI)
      : 0;
  const finalFactor = clamp01((progress - 0.85) / 0.12);
  const heroTextOpacity = 1 - clamp01((progress - 0.06) / 0.09);
  const labelVisibility =
    progress >= 0.22 && progress <= 0.76
      ? progress < 0.36
        ? easeInOutQuart((progress - 0.22) / 0.14)
        : progress > 0.65
          ? 1 - easeInOutQuart((progress - 0.65) / 0.11)
          : 1
      : 0;

  const macroIngredient = scene.ingredients.find((i) => i.macroFocus) || scene.ingredients[0];

  const cx = stageSize.w / 2;
  const cy = stageSize.h / 2;

  // Clean non-overlapping hero dish scale
  const heroBaseDiameter = isMobile ? 200 : Math.min(370, stageSize.h * 0.48);
  const heroScale = 1 - explode * 0.24 + macroFactor * 0.18 + finalFactor * 0.05;
  const heroTiltX = -mouse.y * 4.5;
  const heroTiltY = mouse.x * 5.5 + (scene.motionSignature === "fold-unfold" ? explode * 10 : 0);

  return (
    <section
      ref={trackRef}
      id="masterpiece"
      className="relative h-[440vh] w-full bg-[#180C15] text-[#FFF4E6]"
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden"
        style={{ perspective: "1500px" }}
      >
        {/* Studio Aubergine Ambient Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 62% 54% at 50% 50%, ${scene.glowColor} 0%, rgba(37, 19, 33, 0.94) 54%, #140912 100%)`,
            transition: "background 0.7s ease",
          }}
        />

        {/* Crisp Figma architectural orbit guides */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2"
          viewBox="0 0 640 640"
        >
          <circle
            cx="320"
            cy="320"
            r="225"
            fill="none"
            stroke="#FFD66B"
            strokeWidth="0.7"
            strokeDasharray="4 8"
            opacity={0.14 + explode * 0.14}
          />
          <circle
            cx="320"
            cy="320"
            r="295"
            fill="none"
            stroke="#FFF4E6"
            strokeWidth="0.5"
            opacity={0.08 + explode * 0.08}
          />
          <line x1="320" y1="24" x2="320" y2="616" stroke="#FFF4E6" strokeWidth="0.4" opacity="0.06" />
          <line x1="24" y1="320" x2="616" y2="320" stroke="#FFF4E6" strokeWidth="0.4" opacity="0.06" />
        </svg>

        {/* Soft warm bloom on Reveal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
          style={{
            background: scene.accent,
            opacity: 0.08 + finalFactor * 0.18 + macroFactor * 0.06,
          }}
        />

        {/* Top Bar Meta */}
        <div className="pointer-events-none absolute left-5 right-5 top-20 z-30 flex items-center justify-between sm:left-8 sm:right-8">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: scene.accent, boxShadow: `0 0 12px ${scene.accent}` }}
            />
            <span className="font-space text-[10px] font-bold tracking-[0.2em] text-[#FFF4E6]/80 uppercase">
              {scene.shortName} · {scene.motionLabel}
            </span>
          </div>
          <span className="hidden rounded-full border border-[#FFF4E6]/18 bg-[#251321]/70 px-3 py-1 font-space text-[10px] font-bold tracking-[0.18em] text-[#FFD66B] uppercase backdrop-blur sm:inline-flex">
            {STAGE_NAMES[stageIdx]} · {Math.round(progress * 100)}%
          </span>
        </div>

        {/* Left vertical stage rail (xl+) */}
        <div className="pointer-events-none absolute left-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 2xl:flex">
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
          className="pointer-events-none absolute inset-x-0 top-[9%] z-30 px-5 text-center"
          style={{
            opacity: heroTextOpacity,
            transform: `translate3d(0, ${(1 - heroTextOpacity) * -28}px, 0)`,
            willChange: "transform, opacity",
          }}
        >
          <p className="font-space text-[11px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Twiggy Editorial · {scene.name}
          </p>
          <h1 className="font-editorial mx-auto mt-1 max-w-4xl text-[clamp(2.4rem,5.8vw,4.8rem)] leading-[0.92] text-[#FFF4E6]">
            Not just food. <span className="italic text-[#FFD66B]">A masterpiece.</span>
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#FFF4E6]/75 sm:text-sm">
            Every layer has a story. Scroll to peel back the ingredients.
          </p>
        </div>

        {/* ========== EXACT SYNCHRONIZED SVG LEADER LINES (Desktop, zero collision) ========== */}
        {!isMobile && labelVisibility > 0.02 && (
          <svg
            aria-hidden="true"
            width={stageSize.w}
            height={stageSize.h}
            viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
            className="pointer-events-none absolute inset-0 z-20"
            style={{ opacity: labelVisibility }}
          >
            {scene.ingredients.map((ing, idx) => {
              const slot = slots[idx];
              if (!slot || slot.side === "top") return null;

              const isLeft = slot.side === "left";
              const elemX = cx + slot.x * explode;
              const elemY = cy + slot.y * explode;
              const edgeX = elemX + (isLeft ? -54 : 54);
              const cardEdgeX = isLeft ? 236 : stageSize.w - 236;
              const cardY = cy + slot.calloutY;
              const seqOpacity = clamp01((labelVisibility - idx * 0.06) * 2.2);

              // Skip line if element hasn't separated yet
              if (isLeft ? edgeX <= cardEdgeX + 6 : edgeX >= cardEdgeX - 6) return null;

              return (
                <g key={ing.id} style={{ opacity: seqOpacity }}>
                  <line
                    x1={edgeX}
                    y1={elemY}
                    x2={cardEdgeX}
                    y2={cardY}
                    stroke={ing.accent}
                    strokeWidth="1.2"
                    strokeDasharray="3 4"
                    opacity="0.72"
                  />
                  <circle cx={edgeX} cy={elemY} r="4" fill={ing.accent} />
                  <rect
                    x={cardEdgeX - 3}
                    y={cardY - 3}
                    width="6"
                    height="6"
                    rx="1"
                    fill="#FFF4E6"
                    stroke={ing.accent}
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* ========== DEDICATED OUTER-LANE CALLOUT CARDS (Desktop, guaranteed clear lane) ========== */}
        {!isMobile && labelVisibility > 0.02 && (
          <div className="pointer-events-none absolute inset-0 z-30">
            {scene.ingredients.map((ing, idx) => {
              const slot = slots[idx];
              if (!slot || slot.side === "top") return null;
              const isLeft = slot.side === "left";
              const seqOpacity = clamp01((labelVisibility - idx * 0.06) * 2.2);
              const topPx = cy + slot.calloutY;

              return (
                <div
                  key={ing.id}
                  className={`absolute w-[204px] rounded-xl border border-[#FFF4E6]/14 bg-[#251321]/82 px-3.5 py-2.5 shadow-xl backdrop-blur-md ${
                    isLeft ? "left-8 text-right" : "right-8 text-left"
                  }`}
                  style={{
                    top: `${topPx}px`,
                    opacity: seqOpacity,
                    transform: `translate3d(0, calc(-50% + ${(1 - seqOpacity) * 10}px), 0)`,
                    willChange: "transform, opacity",
                  }}
                >
                  <p className="font-space text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: ing.accent }}>
                    {ing.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#FFF4E6]/82">{ing.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* ========== HERO DISH + NON-OVERLAPPING FLOATING INGREDIENTS ========== */}
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full items-center justify-center"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Contact shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-black/75 blur-[65px]"
              style={{
                width: `${heroBaseDiameter * 1.05}px`,
                height: `${heroBaseDiameter * 0.45}px`,
                opacity: 0.62 - explode * 0.22,
                transform: `translate3d(-50%, ${heroBaseDiameter * 0.4}px, 0) scale(${0.92 + explode * 0.12})`,
              }}
            />

            {/* Main Real Hero Photograph */}
            <div
              className="relative flex items-center justify-center"
              style={{
                transformStyle: "preserve-3d",
                transform: `scale(${heroScale}) rotateX(${heroTiltX}deg) rotateY(${heroTiltY}deg)`,
                willChange: "transform",
              }}
            >
              {/* Soft rising steam */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 flex -translate-x-1/2 gap-5"
                style={{ opacity: 0.65 + finalFactor * 0.3 - explode * 0.35 }}
              >
                <span className="animate-steam-wisp h-16 w-2.5 rounded-full bg-[#FFF4E6]/28 blur-[6px]" />
                <span
                  className="animate-steam-wisp h-20 w-3.5 rounded-full bg-[#FFD66B]/24 blur-[8px]"
                  style={{ animationDelay: "0.75s" }}
                />
                <span
                  className="animate-steam-wisp h-14 w-2.5 rounded-full bg-[#FFF4E6]/22 blur-[6px]"
                  style={{ animationDelay: "1.5s" }}
                />
              </div>

              <div
                className="relative overflow-hidden rounded-full border-[3px] border-[#FFD66B]/38 shadow-[0_48px_100px_-20px_rgba(0,0,0,0.92),0_0_0_12px_rgba(255,244,230,0.04)]"
                style={{
                  width: `${heroBaseDiameter}px`,
                  height: `${heroBaseDiameter}px`,
                  filter: `brightness(${1 + finalFactor * 0.08 - explode * 0.08}) contrast(${1.04 + macroFactor * 0.07}) saturate(${1.08 + macroFactor * 0.08})`,
                }}
              >
                <img
                  src={scene.image}
                  alt={scene.name}
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${1.04 + macroFactor * 0.2})`,
                    willChange: "transform",
                  }}
                />
                <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_52px_rgba(20,9,18,0.4)] ring-1 ring-inset ring-white/25" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      "linear-gradient(125deg, rgba(255,244,230,0.22) 0%, transparent 32%, transparent 70%, rgba(255,157,56,0.18) 100%)",
                  }}
                />
              </div>
            </div>

            {/* Mathematically Spaced Non-Overlapping Food Elements */}
            {scene.ingredients.map((ing, idx) => {
              const slot = slots[idx];
              if (!slot) return null;

              // Stagger launch slightly so elements cascade outward smoothly like silk!
              const stagger = idx * 0.035;
              const localEx = clamp01((explode - stagger) / (1 - stagger * 0.6));
              const easedLocal = easeInOutQuart(localEx);

              const tx = slot.x * easedLocal + (isMobile ? 0 : mouse.x * (idx % 2 === 0 ? 4 : -4) * easedLocal);
              const ty = slot.y * easedLocal + (isMobile ? 0 : mouse.y * (idx % 2 === 0 ? 3 : -3) * easedLocal);
              const rz = (idx % 2 === 0 ? -4 : 4) * easedLocal;
              const sc = 0.45 + 0.55 * easedLocal;
              const cutout = getIsolatedCutout(ing);
              const size = isMobile ? 64 : cutout ? 116 : 96;
              const photo = cutout || getElementPhoto(scene, ing);
              const isDroplet = ing.kind === "droplet";

              return (
                <div
                  key={ing.id}
                  className="pointer-events-none absolute z-20"
                  style={{
                    left: "50%",
                    top: "50%",
                    width: `${size}px`,
                    height: `${size}px`,
                    marginLeft: `${-size / 2}px`,
                    marginTop: `${-size / 2}px`,
                    opacity: easedLocal > 0.02 ? Math.min(1, easedLocal * 1.4) : 0,
                    transform: `translate3d(${tx}px, ${ty}px, 0) rotateZ(${rz}deg) scale(${sc})`,
                    willChange: "transform, opacity",
                  }}
                >
                  {cutout ? (
                    <div
                      className="relative h-full w-full"
                      style={{
                        mixBlendMode: "lighten",
                        WebkitMaskImage: "radial-gradient(circle at center, #000 54%, transparent 94%)",
                        maskImage: "radial-gradient(circle at center, #000 54%, transparent 94%)",
                        filter: "contrast(1.14) saturate(1.14)",
                      }}
                    >
                      <img src={photo} alt={ing.label} className="h-full w-full object-contain" />
                    </div>
                  ) : (
                    <div
                      className={`relative h-full w-full overflow-hidden border-2 bg-[#251321] ${
                        isDroplet
                          ? "rounded-[62%_38%_54%_46%/50%_58%_42%_50%]"
                          : ing.kind === "shell-top"
                            ? "rounded-[48%_48%_24%_24%]"
                            : "rounded-full"
                      }`}
                      style={{
                        borderColor: `${ing.accent}CC`,
                        boxShadow: `0 18px 36px -10px rgba(0,0,0,0.85), 0 0 22px ${ing.accent}2B`,
                      }}
                    >
                      <img
                        src={photo}
                        alt={ing.label}
                        className="h-full w-full object-cover"
                        style={{
                          objectPosition: ing.cropPosition || "50% 50%",
                          transform: "scale(1.36)",
                        }}
                      />
                    </div>
                  )}

                  {/* Compact non-overlapping pill tag */}
                  <div
                    className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-space text-[8px] font-bold tracking-wider text-[#180C15] uppercase shadow-md"
                    style={{ backgroundColor: ing.accent }}
                  >
                    {ing.label.split(" ")[0]}
                  </div>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Stage 3 Macro Detail Caption */}
        {macroFactor > 0.15 && (
          <div
            className="pointer-events-none absolute bottom-[17%] left-1/2 z-30 w-[90vw] max-w-md -translate-x-1/2 rounded-full border border-[#FFD66B]/45 bg-[#251321]/88 px-5 py-2.5 text-center shadow-2xl backdrop-blur-md"
            style={{ opacity: macroFactor, willChange: "opacity" }}
          >
            <p className="font-space text-[10px] font-bold tracking-[0.2em] text-[#FFD66B] uppercase">
              Macro Texture · {macroIngredient.label}
            </p>
            <p className="mt-0.5 text-xs text-[#FFF4E6]/88">
              {macroIngredient.macroFocus?.caption || macroIngredient.description}
            </p>
          </div>
        )}

        {/* Stage 5 Final Reveal & CTAs */}
        <div
          className="absolute inset-x-0 bottom-[16%] z-30 px-5 text-center"
          style={{
            opacity: finalFactor,
            pointerEvents: finalFactor > 0.4 ? "auto" : "none",
            transform: `translate3d(0, ${(1 - finalFactor) * 24}px, 0)`,
            willChange: "transform, opacity",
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
              className="inline-flex items-center gap-2 rounded-full border border-[#FFF4E6]/35 bg-[#251321]/78 px-6 py-3.5 font-space text-xs font-bold tracking-[0.14em] text-[#FFF4E6] uppercase backdrop-blur hover:border-[#FFD66B]"
            >
              <Sparkles className="h-4 w-4 text-[#FFD66B]" />
              Chat With Genie
            </Link>
          </div>
        </div>

        {/* Scroll Hint */}
        <div
          className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 text-center"
          style={{ opacity: heroTextOpacity, willChange: "opacity" }}
        >
          <p className="font-space text-[10px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Scroll to explore the magic ↓
          </p>
        </div>

        {/* Bottom Thumbnail Dish Selector Dock */}
        <div className="absolute bottom-4 left-1/2 z-40 w-[94vw] max-w-3xl -translate-x-1/2">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto rounded-full border border-[#FFF4E6]/18 bg-[#251321]/84 p-1.5 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.8)] backdrop-blur-lg">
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
