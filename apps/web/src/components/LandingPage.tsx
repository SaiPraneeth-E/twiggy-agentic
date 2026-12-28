"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Clock,
  Flame,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { CITY_COLLECTIONS, COLLAGE_DISHES, MEDIA } from "@/lib/media";
import { GenieOrb, type GenieOrbState } from "@/components/GenieOrb";
import { FoodCursorCanvas } from "@/components/FoodCursorCanvas";
import { ExplodedDishStage } from "@/components/ExplodedDishStage";

const STORY_STEPS: Array<{
  num: string;
  title: string;
  desc: string;
  example: string;
  orbState: GenieOrbState;
  tag: string;
}> = [
  {
    num: "01",
    title: "You describe what you want.",
    desc: "Type or speak naturally—mood, spice level, cravings, budget, or even Hinglish.",
    example: "“Something spicy under ₹300, no peanuts, arrives fast.”",
    orbState: "idle",
    tag: "Natural Language",
  },
  {
    num: "02",
    title: "Genie understands your preferences.",
    desc: "Your diet (veg, Jain, eggetarian), blocked allergens, and city travel along automatically.",
    example: "Diet: Veg · Blocked: Peanut · City: Bengaluru",
    orbState: "thinking",
    tag: "Preference Memory",
  },
  {
    num: "03",
    title: "Genie finds matching dishes.",
    desc: "Searches 120 restaurants and 3,000 dishes across 6 cities with live ETA math—zero guessing.",
    example: "3 open matches · ETA 22–28 min · Verified safe",
    orbState: "thinking",
    tag: "Live Discovery",
  },
  {
    num: "04",
    title: "Genie builds your cart.",
    desc: "Add dishes, double quantities, or swap for something milder—pricing updates transparently.",
    example: "Subtotal + Delivery + GST calculated live",
    orbState: "idle",
    tag: "Smart Cart",
  },
  {
    num: "05",
    title: "You confirm your order.",
    desc: "Nothing is ever placed silently. You inspect the full preview and give the final yes.",
    example: "Single-use confirmation · Live kitchen tracking",
    orbState: "success",
    tag: "Zero Surprises",
  },
];

const ZERO_GUESSWORK_FEATURES = [
  {
    icon: Leaf,
    title: "Dietary Preferences",
    desc: "Veg, non-veg, eggetarian, or Jain—strictly checked against real dish metadata every single time.",
    color: "#6D9D57",
  },
  {
    icon: ShieldCheck,
    title: "Allergen Protection",
    desc: "Peanuts, tree nuts, dairy, gluten, soy, egg, or shellfish are filtered out before anything enters your cart.",
    color: "#F04B32",
  },
  {
    icon: Sparkles,
    title: "Jain-Friendly Discovery",
    desc: "Never inferred from vegetarian status—only explicitly certified Jain-compatible dishes make the cut.",
    color: "#FFD66B",
  },
  {
    icon: Wallet,
    title: "Budget-Aware Ordering",
    desc: "Respects your daily spending limit and pauses automatically for explicit approval above ₹2,000.",
    color: "#FF9D38",
  },
  {
    icon: Clock,
    title: "Deterministic ETA",
    desc: "Real preparation time plus distance-based travel estimation so you know when dinner truly arrives.",
    color: "#6D9D57",
  },
  {
    icon: Flame,
    title: "Personalized Memory",
    desc: "Remembers your go-to favourites—ask for “my usual order” and Genie has it previewed in seconds.",
    color: "#F04B32",
  },
];

const HERO_WORDS = ["CRAVINGS", "HAVE", "A", "NEW", "LANGUAGE."];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [cursorFx, setCursorFx] = useState(true);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const heroContentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.15]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STORY_STEPS.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setMousePos({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const scrollCarousel = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir === "right" ? 360 : -360, behavior: "smooth" });
  };

  return (
    <div className="grain-overlay relative min-h-screen bg-[#FFF4E6] text-[#251321]">
      <FoodCursorCanvas enabled={cursorFx} />

      {/* ========== Floating Editorial Navbar ========== */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "border-b border-[#251321]/10 bg-[#FFF4E6]/90 py-3 backdrop-blur-md"
            : "bg-transparent py-5"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="stamp-btn flex h-9 w-9 items-center justify-center rounded-sm bg-[#E83E26] text-[#FFF9EF] transition-transform group-hover:rotate-6">
              <Sparkles className="h-4 w-4" />
            </span>
            <span
              className={`font-display text-lg font-extrabold tracking-[0.04em] transition-colors ${
                scrolled ? "text-[#1D0F19]" : "text-[#FFF9EF]"
              }`}
            >
              TWIGGY
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {[
              ["3D Dish Story", "#masterpiece"],
              ["Cravings", "#cravings"],
              ["How Genie Works", "#genie"],
              ["Six Cities", "#cities"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className={`editorial-link text-sm font-medium transition-colors ${
                  scrolled ? "text-[#251321]/80 hover:text-[#251321]" : "text-[#FFF4E6]/85 hover:text-[#FFF4E6]"
                }`}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCursorFx((v) => !v)}
              title="Toggle cursor food sparkles"
              className={`hidden rounded-full border px-3 py-1.5 font-space text-[11px] font-semibold tracking-wider uppercase transition sm:inline-flex ${
                scrolled
                  ? "border-[#251321]/15 text-[#251321]/70 hover:border-[#F04B32]"
                  : "border-[#FFF4E6]/25 text-[#FFF4E6]/80 hover:border-[#FFD66B]"
              }`}
            >
              {cursorFx ? "FX On" : "FX Off"}
            </button>
            <Link
              href="/app"
              className="stamp-btn group inline-flex items-center gap-1.5 rounded-sm bg-[#FFD44D] px-5 py-2.5 font-space text-xs font-bold tracking-wider text-[#1D0F19] uppercase"
            >
              Meet Genie
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ========== HERO SECTION ========== */}
      <section
        ref={heroRef}
        className="relative flex min-h-[100svh] items-center overflow-hidden bg-[#251321] pt-20 pb-16 text-[#FFF4E6]"
      >
        {/* Full-bleed cinematic backdrop with slow Ken Burns + scroll parallax */}
        <motion.div className="absolute inset-0 z-0" style={{ y: heroBgY }}>
          <img
            src={MEDIA.heroKitchen}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = MEDIA.heroBiryani;
            }}
            alt="Cinematic Indian kitchen flames and aromatic spices"
            className="animate-ken-burns h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#251321]/95 via-[#251321]/72 to-[#251321]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#251321] via-transparent to-[#251321]/50" />
        </motion.div>

        {/* Subtle warm saffron atmospheric orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-10%] top-[20%] h-[420px] w-[420px] rounded-full bg-[#F04B32]/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-10%] right-[5%] h-[380px] w-[380px] rounded-full bg-[#FF9D38]/20 blur-[110px]"
        />

        <motion.div
          style={{ opacity: heroContentOpacity }}
          className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14"
        >
          {/* Left Editorial Column */}
          <div className="min-w-0 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#FFD66B]/30 bg-[#FFF4E6]/8 px-4 py-1.5 backdrop-blur-sm"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-[#FFD66B] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FFD66B]" />
              </span>
              <span className="font-space text-[11px] font-semibold tracking-[0.16em] text-[#FFD66B] uppercase">
                120 Kitchens · 3,000 Dishes · 6 Indian Cities
              </span>
            </motion.div>

            {/* Word-by-word expressive Syne + Fraunces italic headline — sized cleanly for zero clipping */}
            <h1 className="font-display text-[clamp(2.45rem,4.9vw,4.65rem)] font-extrabold leading-[0.94] tracking-[-0.035em] text-[#FFF9EF]">
              {HERO_WORDS.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={{ opacity: 0, y: 34 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.65,
                    delay: 0.12 + idx * 0.09,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`mr-[0.2em] inline-block ${
                    word === "NEW" || word === "LANGUAGE."
                      ? "font-editorial font-normal italic tracking-[-0.02em] text-[#FFD44D]"
                      : ""
                  }`}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.65 }}
              className="mt-7 max-w-xl text-base leading-relaxed text-[#FFF4E6]/80 sm:text-lg"
            >
              Tell Genie what you&apos;re hungry for. We&apos;ll find the food, the flavour, and the
              perfect bite—with zero dietary guesswork and live kitchen tracking.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.8 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link
                href="/app"
                className="stamp-btn group inline-flex items-center gap-2.5 rounded-sm bg-[#E83E26] px-7 py-4 font-space text-xs font-bold tracking-[0.12em] text-[#FFF9EF] uppercase"
              >
                <span>Let&apos;s Find Your Food</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/app?prompt=Order%20something%20spicy%20under%20%E2%82%B9300%20that%20arrives%20in%2030%20minutes%2C%20no%20peanuts%2C%20I%27m%20vegetarian."
                className="inline-flex items-center gap-2.5 rounded-sm border-2 border-[#FFF9EF]/60 bg-[#1D0F19]/40 px-6 py-4 font-space text-xs font-bold tracking-[0.12em] text-[#FFF9EF] uppercase backdrop-blur-sm transition hover:border-[#FFD44D] hover:text-[#FFD44D]"
              >
                <Sparkles className="h-4 w-4 text-[#FFD44D]" />
                Meet Genie
              </Link>
            </motion.div>
          </div>

          {/* Right Floating Cinematic Dish Composition */}
          <div className="relative flex items-center justify-center lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[390px]"
              style={{
                transform: `translate3d(${mousePos.x * -10}px, ${mousePos.y * -10}px, 0)`,
                transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {/* Steam wisps rising */}
              <div aria-hidden="true" className="pointer-events-none absolute -top-8 left-1/2 flex -translate-x-1/2 gap-4">
                <span className="animate-steam-wisp h-10 w-1.5 rounded-full bg-[#FFF4E6]/30 blur-[2px]" />
                <span
                  className="animate-steam-wisp h-14 w-2 rounded-full bg-[#FFD66B]/30 blur-[3px]"
                  style={{ animationDelay: "0.8s" }}
                />
                <span
                  className="animate-steam-wisp h-10 w-1.5 rounded-full bg-[#FFF4E6]/25 blur-[2px]"
                  style={{ animationDelay: "1.6s" }}
                />
              </div>

              {/* Hero dish framed cleanly with risograph border & zero overlapping badges */}
              <div className="relative overflow-hidden rounded-sm border-2 border-[#FFD44D]/65 shadow-[10px_10px_0px_#E83E26]">
                <img
                  src={MEDIA.heroBiryani}
                  alt="Steaming Hyderabadi biryani in hammered brass handi"
                  className="aspect-[4/4.3] w-full object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1D0F19]/92 via-transparent to-transparent" />
                <span className="rubber-stamp absolute left-4 top-4 border-[#1D0F19] bg-[#FFD44D] text-[#1D0F19]">
                  ★ 4.8 Top Pick
                </span>
                <div className="absolute bottom-4 left-4 right-24">
                  <p className="font-space text-[10px] font-bold tracking-[0.18em] text-[#FFD44D] uppercase">
                    Signature Pick
                  </p>
                  <p className="font-editorial text-2xl leading-tight text-[#FFF9EF]">Hyderabadi Dum Biryani</p>
                </div>
              </div>

              {/* Floating Genie Orb badge — top-right corner clear of headline */}
              <div
                className="absolute -right-6 -top-6 hidden sm:block"
                style={{
                  transform: `translate3d(${mousePos.x * 14}px, ${mousePos.y * 14}px, 0)`,
                  transition: "transform 0.3s ease-out",
                }}
              >
                <GenieOrb size="md" state="idle" />
              </div>

              {/* Floating ETA ticket — positioned cleanly at left-mid outside the bottom title */}
              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -left-10 top-[26%] hidden rounded-sm border-2 border-[#1D0F19] bg-[#FFF9EF] px-3.5 py-2.5 text-[#1D0F19] shadow-[4px_4px_0px_#1D0F19] sm:block"
              >
                <p className="font-space text-[9px] font-bold tracking-wider text-[#E83E26] uppercase">
                  Spice 4/5 · Live ETA
                </p>
                <p className="font-display mt-0.5 text-sm font-extrabold">Arrives in 24 min</p>
                <p className="font-editorial text-[11px] italic text-[#1D0F19]/65">&ldquo;Make it two, Genie&rdquo;</p>
              </motion.div>

              {/* Floating second dish peek — cleanly docked bottom-right away from text */}
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-6 -right-6 hidden w-24 overflow-hidden rounded-sm border-2 border-[#FFD44D] shadow-[4px_4px_0px_#1D0F19] sm:block"
              >
                <img src={MEDIA.paneer} alt="Paneer Tikka" className="aspect-square w-full object-cover" />
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll Indicator */}
        <a
          href="#cravings"
          className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FFF9EF]/70 transition hover:text-[#FFD44D]"
        >
          <span className="font-space text-[10px] tracking-[0.22em] uppercase">Scroll</span>
          <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.8, repeat: Infinity }}>
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </a>
      </section>

      {/* ========== Editorial Marquee Band ========== */}
      <div className="overflow-hidden border-y border-[#251321]/10 bg-[#F04B32] py-3.5 text-[#FFF4E6]">
        <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap font-space text-xs font-bold tracking-[0.2em] uppercase">
          {Array.from({ length: 2 }).map((_, loop) => (
            <React.Fragment key={loop}>
              <span>Bengaluru</span>
              <span className="text-[#FFD66B]">✦</span>
              <span className="font-editorial text-lg font-normal lowercase italic tracking-normal">Hyderabadi Biryani</span>
              <span className="text-[#FFD66B]">✦</span>
              <span>Mumbai</span>
              <span className="text-[#FFD66B]">✦</span>
              <span className="font-editorial text-lg font-normal lowercase italic tracking-normal">Crispy Masala Dosa</span>
              <span className="text-[#FFD66B]">✦</span>
              <span>Delhi</span>
              <span className="text-[#FFD66B]">✦</span>
              <span className="font-editorial text-lg font-normal lowercase italic tracking-normal">Charred Paneer Tikka</span>
              <span className="text-[#FFD66B]">✦</span>
              <span>Hyderabad</span>
              <span className="text-[#FFD66B]">✦</span>
              <span>Pune</span>
              <span className="text-[#FFD66B]">✦</span>
              <span>Chennai</span>
              <span className="text-[#FFD66B]">✦</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ========== CENTERPIECE: 3D EXPLODED INDIAN DISH SCROLL EXPERIENCE ========== */}
      <ExplodedDishStage initialDishId="biryani" />

      {/* ========== SECTION A: EDITORIAL FOOD COLLAGE ========== */}
      <section id="cravings" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-space text-xs font-bold tracking-[0.2em] text-[#F04B32] uppercase">
              01 / The Spread
            </p>
            <h2 className="font-display mt-2 text-[clamp(2.5rem,5.2vw,4.4rem)] font-extrabold leading-[0.94] text-[#1D0F19]">
              A little hungry. <span className="font-editorial font-normal italic text-[#E83E26]">A lot of options.</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#251321]/70">
            Click any plate to ask Genie directly—every dish connects straight to our live catalog of 120
            restaurants and 3,000 dishes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4 md:grid-rows-[270px_270px]">
          {COLLAGE_DISHES.slice(0, 5).map((dish, idx) => (
            <motion.div
              key={dish.id}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.08 }}
              className={`${dish.span} ink-card group relative overflow-hidden rounded-sm bg-[#1D0F19]`}
            >
              <Link href={`/app?prompt=${encodeURIComponent(dish.prompt)}`} className="block h-full w-full">
                <img
                  src={dish.image}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = MEDIA.heroBiryani;
                  }}
                  alt={dish.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#251321]/85 via-[#251321]/15 to-transparent transition-opacity group-hover:from-[#251321]/92" />
                <div className="absolute left-4 top-4 rounded-full bg-[#FFF4E6]/90 px-3 py-1 font-space text-[10px] font-bold tracking-wider text-[#251321] uppercase backdrop-blur">
                  {dish.cuisine}
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-[#FFD66B]">{dish.city}</p>
                    <h3 className="font-editorial text-2xl leading-tight text-[#FFF4E6] sm:text-3xl">
                      {dish.title}
                    </h3>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F04B32] text-[#FFF4E6] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Lower asymmetric 2-up editorial row */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {COLLAGE_DISHES.slice(5).map((dish, idx) => (
            <motion.div
              key={dish.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.1 }}
              className="ink-card group relative h-64 overflow-hidden rounded-sm bg-[#1D0F19] sm:h-72"
            >
              <Link href={`/app?prompt=${encodeURIComponent(dish.prompt)}`} className="block h-full w-full">
                <img
                  src={dish.image}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = MEDIA.dosa;
                  }}
                  alt={dish.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#251321]/85 via-[#251321]/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
                  <div>
                    <p className="font-space text-[10px] font-bold tracking-[0.16em] text-[#FFD66B] uppercase">
                      {dish.cuisine} · {dish.city}
                    </p>
                    <h3 className="font-editorial text-3xl text-[#FFF4E6]">{dish.title}</h3>
                  </div>
                  <span className="rounded-full bg-[#FFF4E6] px-4 py-2 font-space text-[11px] font-bold text-[#251321] uppercase transition group-hover:bg-[#F04B32] group-hover:text-[#FFF4E6]">
                    Order →
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ========== SECTION B: INTERACTIVE GENIE SEQUENCE ========== */}
      <section id="genie" className="border-y border-[#251321]/10 bg-[#FFF9F2] py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 text-center">
            <p className="font-space text-xs font-bold tracking-[0.2em] text-[#F04B32] uppercase">
              02 / How It Works
            </p>
            <h2 className="font-display mt-2 text-[clamp(2.5rem,5.2vw,4.4rem)] font-extrabold leading-[0.94] text-[#1D0F19]">
              Your cravings. <span className="font-editorial font-normal italic text-[#E83E26]">Genie&apos;s command.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left step selector */}
            <div className="space-y-3 lg:col-span-6">
              {STORY_STEPS.map((step, i) => {
                const active = i === activeStep;
                return (
                  <button
                    key={step.num}
                    onClick={() => setActiveStep(i)}
                    className={`w-full rounded-sm border-2 p-5 text-left transition-all ${
                      active
                        ? "border-[#1D0F19] bg-[#FFD44D] shadow-[6px_6px_0px_#1D0F19] -translate-x-1 -translate-y-1"
                        : "border-[#1D0F19]/25 bg-[#FFF9EF] hover:border-[#1D0F19] hover:shadow-[4px_4px_0px_#1D0F19]"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`font-space text-xs font-bold tracking-wider ${
                          active ? "text-[#F04B32]" : "text-[#251321]/35"
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-[#251321]">{step.title}</h3>
                        <p className="mt-1 text-sm text-[#251321]/70">{step.desc}</p>
                        {active && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#FFF4E6] px-3 py-1 font-space text-xs font-semibold text-[#251321]"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-[#F04B32]" />
                            {step.example}
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right morphing Genie Orb stage */}
            <div className="flex items-center justify-center lg:col-span-6">
              <div className="relative flex aspect-square w-full max-w-[440px] flex-col items-center justify-center overflow-hidden rounded-[3rem] bg-[#251321] p-10 text-center text-[#FFF4E6] shadow-[0_32px_70px_-24px_rgba(37,19,33,0.6)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-30"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 45%, rgba(255,157,56,0.45), transparent 65%)",
                  }}
                />
                <GenieOrb size="xl" state={STORY_STEPS[activeStep].orbState} />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35 }}
                    className="relative z-10 mt-8"
                  >
                    <p className="font-space text-[11px] font-bold tracking-[0.2em] text-[#FFD66B] uppercase">
                      Step {STORY_STEPS[activeStep].num} · {STORY_STEPS[activeStep].tag}
                    </p>
                    <p className="font-editorial mt-2 text-3xl text-[#FFF4E6]">
                      {STORY_STEPS[activeStep].title}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== SECTION C: HORIZONTAL SIX-CITY CAROUSEL ========== */}
      <section id="cities" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-space text-xs font-bold tracking-[0.2em] text-[#F04B32] uppercase">
              03 / Across Six Cities
            </p>
            <h2 className="font-display mt-2 text-[clamp(2.5rem,5.2vw,4.4rem)] font-extrabold leading-[0.94] text-[#1D0F19]">
              India has a lot <span className="font-editorial font-normal italic text-[#E83E26]">on its plate.</span>
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => scrollCarousel("left")}
              aria-label="Scroll left"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#251321]/20 bg-white text-lg transition hover:border-[#F04B32] hover:bg-[#F04B32] hover:text-white"
            >
              ←
            </button>
            <button
              onClick={() => scrollCarousel("right")}
              aria-label="Scroll right"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#251321]/20 bg-white text-lg transition hover:border-[#F04B32] hover:bg-[#F04B32] hover:text-white"
            >
              →
            </button>
          </div>
        </div>

        <div ref={carouselRef} className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">
          {CITY_COLLECTIONS.map((item) => (
            <motion.div
              key={item.city}
              whileHover={{ y: -6 }}
              transition={{ duration: 0.25 }}
              className="group w-[82vw] shrink-0 snap-start sm:w-[340px]"
            >
              <Link
                href={`/app?prompt=${encodeURIComponent(`Show me top-rated dishes in ${item.city}`)}`}
                className="ink-card block overflow-hidden rounded-sm"
              >
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={item.image}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = MEDIA.heroBiryani;
                    }}
                    alt={item.city}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                  />
                  <span
                    className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full px-3 py-1 font-space text-[10px] font-bold tracking-wider text-[#251321] uppercase"
                    style={{ backgroundColor: item.accent === "#F04B32" ? "#FFD66B" : "#FFF4E6" }}
                  >
                    <MapPin className="h-3 w-3" /> {item.city}
                  </span>
                </div>
                <div className="p-5">
                  <p className="font-space text-[11px] font-semibold tracking-wider text-[#F04B32] uppercase">
                    {item.speciality}
                  </p>
                  <h3 className="font-editorial mt-1 text-3xl text-[#251321]">{item.city}</h3>
                  <p className="mt-1.5 text-sm text-[#251321]/65">{item.tagline}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ========== SECTION D: DARK AUBERGINE — ZERO GUESSWORK ========== */}
      <section id="features" className="relative overflow-hidden bg-[#251321] py-24 text-[#FFF4E6]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-8%] top-[-12%] h-[460px] w-[460px] rounded-full bg-[#F04B32]/15 blur-[130px]"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-space text-xs font-bold tracking-[0.2em] text-[#FFD66B] uppercase">
                04 / Built for Peace of Mind
              </p>
              <h2 className="font-display mt-2 text-[clamp(2.5rem,5.2vw,4.4rem)] font-extrabold leading-[0.94] text-[#FFF9EF]">
                Good food. <span className="font-editorial font-normal italic text-[#FFD44D]">Zero guesswork.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#FFF4E6]/70">
              Every rule is enforced server-side before a single dish touches your cart—so you can order
              boldly with complete trust.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ZERO_GUESSWORK_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: idx * 0.06 }}
                  whileHover={{ y: -4 }}
                  className="ink-card-dark rounded-sm p-7"
                >
                  <div
                    className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${feat.color}22`, color: feat.color }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-[#FFF4E6]">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#FFF4E6]/70">{feat.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========== SECTION E: CINEMATIC FINAL CTA ========== */}
      <section className="relative flex min-h-[72vh] items-center justify-center overflow-hidden bg-[#211F1E] px-5 py-28 text-center text-[#FFF4E6]">
        <img
          src={MEDIA.dessert}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = MEDIA.heroBiryani;
          }}
          alt="Warm saffron gulab jamun finale"
          loading="lazy"
          className="animate-ken-burns absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#251321]/95 via-[#251321]/65 to-[#251321]/85" />

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 mx-auto max-w-4xl"
        >
          <p className="font-space text-xs font-bold tracking-[0.22em] text-[#FFD66B] uppercase">
            05 / The Last Bite Is Always Yours
          </p>
          <h2 className="font-editorial mt-4 text-[clamp(3rem,7vw,6rem)] leading-[0.95] text-[#FFF4E6]">
            Your next favourite meal is just a{" "}
            <span className="italic text-[#FF9D38]">conversation</span> away.
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/app"
              className="group inline-flex items-center gap-3 rounded-full bg-[#F04B32] px-9 py-4 font-space text-xs font-bold tracking-[0.14em] text-[#FFF4E6] uppercase shadow-[0_18px_40px_-10px_rgba(240,75,50,0.75)] transition-all hover:scale-[1.04] hover:bg-[#ff5a40]"
            >
              Chat With Genie
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/app?tab=browse"
              className="inline-flex items-center gap-2 rounded-full border border-[#FFF4E6]/35 px-7 py-4 font-space text-xs font-bold tracking-[0.14em] text-[#FFF4E6] uppercase transition hover:border-[#FFD66B]"
            >
              <Star className="h-4 w-4 text-[#FFD66B]" /> Browse 120 Kitchens
            </Link>
          </div>
        </motion.div>
      </section>

      {/* ========== FOOTER ========== */}
      <footer className="border-t border-[#FFF4E6]/10 bg-[#251321] py-10 text-[#FFF4E6]/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-xs sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F04B32] text-[#FFF4E6]">
              <Sparkles className="h-3 w-3" />
            </span>
            <span className="font-space font-bold tracking-[0.14em] text-[#FFF4E6]">TWIGGY GENIE</span>
          </div>
          <p>AI recommends · Backend validates · You confirm · Commerce executes.</p>
          <div className="flex items-center gap-5 font-medium">
            <Link href="/app" className="hover:text-[#FFD66B]">
              Open Genie
            </Link>
            <a href="/api/docs" className="hover:text-[#FFD66B]">
              API &amp; MCP Docs
            </a>
            <a
              href="https://github.com/SaiPraneeth-E/twiggy-agentic"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FFD66B]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
