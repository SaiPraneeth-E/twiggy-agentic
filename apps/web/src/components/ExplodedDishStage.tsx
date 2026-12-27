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

/**
 * Picks a real photorealistic close-up image source for every floating Figma macro element.
 */
/**
 * Returns a seamless isolated dark-backdrop cutout when available so the food floats
 * completely borderless in mid-air (Figma / Apple keynote style via mix-blend-lighten).
 */
function getIsolatedCutout(ing: IngredientLayer): string | null {
  if (ing.id === "rice" || ing.id === "saffron" || ing.id === "steamed-rice") return MEDIA.ingRice;
  if (ing.id === "herbs" || ing.id === "coriander" || ing.id === "curry-leaves" || ing.id === "mint-water" || ing.id === "poriyal") return MEDIA.ingHerbs;
  if (ing.id === "heart" || ing.id === "paneer-core" || ing.id === "potato" || ing.id === "filling" || ing.id === "chilli") return MEDIA.ingPaneer;
  return null;
}

function getElementPhoto(scene: DishSceneConfig, ing: IngredientLayer): string {
  if (ing.image) return ing.image;
  if (ing.id === "saffron" || ing.id === "gulab") return MEDIA.dessert;
  if (ing.id === "chutney" || ing.id === "curd") return MEDIA.dosa;
  if (ing.id === "sambar" || ing.id === "rasam") return MEDIA.butterChicken;
  if (ing.id === "mint-chutney" || ing.id === "mint-water" || ing.id === "coriander" || ing.id === "curry-leaves" || ing.id === "poriyal") {
    return MEDIA.thali;
  }
  if (ing.id === "tamarind" || ing.id === "chilli" || ing.id === "pickle") return MEDIA.paneer;
  if (ing.id === "sev" || ing.id === "filling") return MEDIA.chaat;
  return scene.image;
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

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 105,
    damping: 26,
    mass: 0.45,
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

  const cx = stageSize.w / 2;
  const cy = stageSize.h / 2;
  const spreadX = isMobile ? 0.62 : Math.min(1.22, stageSize.w / 1080);
  const spreadY = isMobile ? 0.58 : Math.min(1.12, stageSize.h / 680);

  // Main real hero dish transforms
  const heroScale = (isMobile ? 0.9 : 1) * (1 - explode * 0.2 + macroFactor * 0.26 + finalFactor * 0.07);
  const heroTiltX = -mouse.y * 5 + (scene.motionSignature === "vertical-layers" ? explode * 10 : 0);
  const heroTiltY = mouse.x * 7 + (scene.motionSignature === "fold-unfold" ? explode * 12 : 0);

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
        {/* Rich studio aubergine backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 65% 55% at 50% 50%, ${scene.glowColor} 0%, rgba(37, 19, 33, 0.92) 52%, #140912 100%)`,
          }}
        />

        {/* Subtle Figma canvas drafting circles & crosshair lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2"
          viewBox="0 0 680 680"
        >
          <circle
            cx="340"
            cy="340"
            r="210"
            fill="none"
            stroke="#FFD66B"
            strokeWidth="0.7"
            strokeDasharray="4 8"
            opacity={0.16 + explode * 0.14}
          />
          <circle
            cx="340"
            cy="340"
            r="292"
            fill="none"
            stroke="#FFF4E6"
            strokeWidth="0.55"
            opacity={0.1 + explode * 0.08}
          />
          <line x1="340" y1="20" x2="340" y2="660" stroke="#FFF4E6" strokeWidth="0.4" opacity="0.08" />
          <line x1="20" y1="340" x2="660" y2="340" stroke="#FFF4E6" strokeWidth="0.4" opacity="0.08" />
        </svg>

        {/* Warm golden bloom on final reveal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
          style={{
            background: scene.accent,
            opacity: 0.1 + finalFactor * 0.2 + macroFactor * 0.08,
          }}
        />

        {/* Top bar meta */}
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

        {/* Left vertical stage rail */}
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
          className="pointer-events-none absolute inset-x-0 top-[10%] z-30 px-5 text-center transition-opacity duration-200"
          style={{
            opacity: heroTextOpacity,
            transform: `translateY(${(1 - heroTextOpacity) * -28}px)`,
          }}
        >
          <p className="font-space text-[11px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Twiggy Editorial · {scene.name}
          </p>
          <h1 className="font-editorial mx-auto mt-1.5 max-w-4xl text-[clamp(2.6rem,6.5vw,5.4rem)] leading-[0.92] text-[#FFF4E6]">
            Not just food. <span className="italic text-[#FFD66B]">A masterpiece.</span>
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs text-[#FFF4E6]/75 sm:text-sm">
            Every layer has a story. Scroll to peel back the ingredients.
          </p>
        </div>

        {/* FIGMA-STYLE SVG ELBOWED LEADER LINES (Desktop) */}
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
              const ex = cx + ing.explode.x * spreadX * explode * 1.15;
              const ey = cy + ing.explode.y * spreadY * explode * 1.05;
              const isLeft = ing.callout.side === "left";
              const labelX = isLeft ? Math.max(240, stageSize.w * 0.19) : Math.min(stageSize.w - 240, stageSize.w * 0.81);
              const labelY = (ing.callout.topPct / 100) * stageSize.h;
              const elbowX = isLeft ? ex - 38 : ex + 38;
              const seqOpacity = clamp01((labelVisibility - idx * 0.08) * 2.2);

              return (
                <g key={ing.id} style={{ opacity: seqOpacity }}>
                  <polyline
                    points={`${ex},${ey} ${elbowX},${labelY} ${labelX},${labelY}`}
                    fill="none"
                    stroke={ing.accent}
                    strokeWidth="1.2"
                    opacity="0.72"
                  />
                  {/* Figma-sharp selection node ring */}
                  <circle cx={ex} cy={ey} r="9" fill="none" stroke={ing.accent} strokeWidth="1" opacity="0.45" />
                  <circle cx={ex} cy={ey} r="3.5" fill={ing.accent} />
                  <rect
                    x={labelX - 3}
                    y={labelY - 3}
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

        {/* Crisp Editorial Ingredient Callout Cards (Desktop) */}
        {!isMobile && labelVisibility > 0.04 && (
          <div className="pointer-events-none absolute inset-0 z-30">
            {scene.ingredients.map((ing, idx) => {
              const seqOpacity = clamp01((labelVisibility - idx * 0.08) * 2.2);
              const isLeft = ing.callout.side === "left";
              return (
                <div
                  key={ing.id}
                  className={`absolute max-w-[205px] rounded-xl border border-[#FFF4E6]/14 bg-[#251321]/78 px-3.5 py-2.5 shadow-xl backdrop-blur-md transition-transform duration-300 ${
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
                  <p className="font-space text-[10px] font-bold tracking-[0.18em] uppercase" style={{ color: ing.accent }}>
                    {ing.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#FFF4E6]/82">{ing.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* ========== PHOTOREALISTIC HERO DISH + FIGMA LAYERED ELEMENTS ========== */}
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full items-center justify-center"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Soft contact shadow beneath dish */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 translate-y-[42%] rounded-full bg-black/70 blur-[70px]"
              style={{
                opacity: 0.58 - explode * 0.2,
                transform: `translate(-50%, ${isMobile ? 28 : 42}%) scale(${0.9 + explode * 0.2})`,
              }}
            />

            {/* Main Real Photorealistic Hero Plate */}
            <div
              className="relative flex items-center justify-center"
              style={{
                transformStyle: "preserve-3d",
                transform: `scale(${heroScale}) rotateX(${heroTiltX}deg) rotateY(${heroTiltY}deg)`,
                transition: "transform 0.14s ease-out",
              }}
            >
              {/* Soft rising steam wisps */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 flex -translate-x-1/2 gap-5"
                style={{ opacity: 0.65 + finalFactor * 0.3 - explode * 0.3 }}
              >
                <span className="animate-steam-wisp h-20 w-3 rounded-full bg-[#FFF4E6]/30 blur-[7px]" />
                <span
                  className="animate-steam-wisp h-24 w-4 rounded-full bg-[#FFD66B]/26 blur-[9px]"
                  style={{ animationDelay: "0.75s" }}
                />
                <span
                  className="animate-steam-wisp h-16 w-3 rounded-full bg-[#FFF4E6]/24 blur-[7px]"
                  style={{ animationDelay: "1.5s" }}
                />
              </div>

              {/* Real high-res hero photograph in sculpted museum plate frame */}
              <div
                className="relative h-[290px] w-[290px] overflow-hidden rounded-full border-[3px] border-[#FFD66B]/35 shadow-[0_48px_100px_-20px_rgba(0,0,0,0.9),0_0_0_12px_rgba(255,244,230,0.04)] sm:h-[380px] sm:w-[380px] lg:h-[430px] lg:w-[430px]"
                style={{
                  filter: `brightness(${1 + finalFactor * 0.08 - explode * 0.1}) contrast(${1.04 + macroFactor * 0.08}) saturate(${1.08 + macroFactor * 0.08})`,
                }}
              >
                <img
                  src={scene.image}
                  alt={scene.name}
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${1.04 + macroFactor * 0.22})`,
                    transition: "transform 0.18s ease-out",
                  }}
                />
                {/* Soft inner studio vignette */}
                <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_55px_rgba(20,9,18,0.42)] ring-1 ring-inset ring-white/25" />
                {/* Specular glass rim sheen sweeping on macro */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      "linear-gradient(125deg, rgba(255,244,230,0.22) 0%, transparent 32%, transparent 70%, rgba(255,157,56,0.18) 100%)",
                    opacity: 0.7 + macroFactor * 0.3,
                  }}
                />
              </div>
            </div>

            {/* Real Photorealistic Floating Figma Food Cutouts & Macro Loupes */}
            {scene.ingredients.map((ing, idx) => {
              const ex = ing.explode.x * spreadX * explode * 1.15;
              const ey = ing.explode.y * spreadY * explode * 1.05;
              const rz = (ing.explode.rotateZ ?? (idx % 2 === 0 ? -4 : 4)) * explode;
              const sc = 0.58 + (1.02 - 0.58) * explode;
              const cutout = getIsolatedCutout(ing);
              const size = Math.round(
                (isMobile ? 96 : cutout ? 158 : 114) *
                  (ing.kind === "core" ? 1.18 : ing.kind === "droplet" ? 0.86 : 1)
              );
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
                    opacity: explode > 0.03 ? Math.min(1, explode * 1.25) : 0,
                    transform: `translate3d(${ex + mouse.x * (idx % 3 + 1) * 6}px, ${ey + mouse.y * (idx % 2 + 1) * 5}px, ${ing.explode.z * explode}px) rotateZ(${rz}deg) scale(${sc})`,
                  }}
                >
                  {cutout ? (
                    /* BORDERLESS real macro food element floating directly in space! */
                    <div
                      className="relative h-full w-full"
                      style={{
                        mixBlendMode: "lighten",
                        WebkitMaskImage: "radial-gradient(circle at center, #000 54%, transparent 94%)",
                        maskImage: "radial-gradient(circle at center, #000 54%, transparent 94%)",
                        filter: "contrast(1.12) saturate(1.14) drop-shadow(0 18px 28px rgba(0,0,0,0.65))",
                      }}
                    >
                      <img src={photo} alt={ing.label} className="h-full w-full object-contain" />
                    </div>
                  ) : (
                    /* Crisp Figma-grade double-ring macro loupe framing REAL food photography */
                    <div
                      className={`relative h-full w-full overflow-hidden shadow-[0_24px_50px_-10px_rgba(0,0,0,0.85)] ${
                        isDroplet
                          ? "rounded-[62%_38%_54%_46%/50%_58%_42%_50%] border-2"
                          : ing.kind === "shell-top"
                            ? "rounded-[48%_48%_24%_24%] border-2"
                            : "rounded-full border-2"
                      }`}
                      style={{
                        borderColor: `${ing.accent}CC`,
                        boxShadow: `0 22px 48px -12px rgba(0,0,0,0.85), 0 0 28px ${ing.accent}33`,
                      }}
                    >
                      <img
                        src={photo}
                        alt={ing.label}
                        className="h-full w-full object-cover"
                        style={{
                          objectPosition: ing.cropPosition || "50% 50%",
                          transform: "scale(1.38)",
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(135deg, rgba(255,255,255,0.28) 0%, transparent 40%, rgba(20,9,18,0.28) 100%)",
                        }}
                      />
                    </div>
                  )}
                  <div
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 font-space text-[8px] font-bold tracking-wider text-[#180C15] uppercase shadow-md"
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
            className="pointer-events-none absolute bottom-[18%] left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#FFD66B]/45 bg-[#251321]/88 px-5 py-2.5 text-center shadow-2xl backdrop-blur-md"
            style={{ opacity: macroFactor }}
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
              className="inline-flex items-center gap-2 rounded-full border border-[#FFF4E6]/35 bg-[#251321]/78 px-6 py-3.5 font-space text-xs font-bold tracking-[0.14em] text-[#FFF4E6] uppercase backdrop-blur hover:border-[#FFD66B]"
            >
              <Sparkles className="h-4 w-4 text-[#FFD66B]" />
              Chat With Genie
            </Link>
          </div>
        </div>

        {/* Scroll hint */}
        <div
          className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 text-center transition-opacity duration-200"
          style={{ opacity: heroTextOpacity }}
        >
          <p className="font-space text-[10px] font-bold tracking-[0.24em] text-[#FFD66B] uppercase">
            Scroll to explore the magic ↓
          </p>
        </div>

        {/* Horizontal Thumbnail Dish Selector Dock */}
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
