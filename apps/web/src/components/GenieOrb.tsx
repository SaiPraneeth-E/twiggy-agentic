"use client";

import React from "react";
import { motion } from "framer-motion";

export type GenieOrbState = "idle" | "thinking" | "success" | "alert";

interface GenieOrbProps {
  size?: "sm" | "md" | "lg" | "xl";
  state?: GenieOrbState;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-9 w-9",
  md: "h-14 w-14",
  lg: "h-24 w-24",
  xl: "h-40 w-40 md:h-48 md:w-48",
};

/**
 * Distinctive animated Twiggy Genie AI Orb.
 * Inspired by saffron, simmering brass pots, glowing spices, and warm flame aura—
 * never looks like a generic purple AI blob.
 */
export function GenieOrb({ size = "md", state = "idle", className = "" }: GenieOrbProps) {
  const gradient =
    state === "success"
      ? "radial-gradient(circle at 30% 28%, #FFE88A 0%, #6D9D57 48%, #251321 100%)"
      : state === "alert"
        ? "radial-gradient(circle at 30% 28%, #FFD66B 0%, #F04B32 52%, #251321 100%)"
        : "radial-gradient(circle at 30% 26%, #FFF4E6 0%, #FFD66B 22%, #FF9D38 48%, #F04B32 76%, #251321 100%)";

  const ringColor =
    state === "success"
      ? "rgba(109, 157, 87, 0.45)"
      : state === "alert"
        ? "rgba(240, 75, 50, 0.5)"
        : "rgba(255, 157, 56, 0.45)";

  return (
    <div className={`relative inline-flex items-center justify-center ${SIZE_MAP[size]} ${className}`}>
      {/* Outer ambient halo */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-[-18%] rounded-full blur-xl"
        style={{ background: ringColor }}
        animate={{
          scale: state === "thinking" ? [1, 1.28, 1] : [1, 1.12, 1],
          opacity: state === "thinking" ? [0.5, 0.9, 0.5] : [0.35, 0.58, 0.35],
        }}
        transition={{
          duration: state === "thinking" ? 1.4 : 3.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Orbital spice ring */}
      {(size === "lg" || size === "xl") && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-[-12%] rounded-full border border-dashed border-[#FFD66B]/40"
          animate={{ rotate: 360 }}
          transition={{ duration: state === "thinking" ? 6 : 22, repeat: Infinity, ease: "linear" }}
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#FFD66B] shadow-[0_0_10px_#FFD66B]" />
          <span className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#F04B32]" />
        </motion.span>
      )}

      {/* Main sculpted glowing orb */}
      <motion.div
        className="relative h-full w-full overflow-hidden rounded-full shadow-[inset_0_-10px_24px_rgba(37,19,33,0.45),0_14px_38px_-10px_rgba(240,75,50,0.55)]"
        style={{ background: gradient }}
        animate={
          state === "thinking"
            ? { scale: [1, 1.09, 0.97, 1], rotate: [0, 8, -8, 0] }
            : state === "success"
              ? { scale: [0.92, 1.1, 1] }
              : { scale: [1, 1.045, 1] }
        }
        transition={{
          duration: state === "thinking" ? 1.1 : state === "success" ? 0.5 : 3.8,
          repeat: state === "success" ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Internal flowing highlight */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 opacity-60"
          style={{
            background:
              "conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(255,244,230,0.5) 60deg, transparent 150deg, rgba(255,214,107,0.45) 260deg, transparent 360deg)",
          }}
          animate={{ rotate: -360 }}
          transition={{ duration: state === "thinking" ? 2.4 : 10, repeat: Infinity, ease: "linear" }}
        />

        {/* Specular glass reflection */}
        <div
          aria-hidden="true"
          className="absolute left-[18%] top-[14%] h-[28%] w-[36%] -rotate-12 rounded-full bg-white/45 blur-[2px]"
        />

        {/* Expressive minimalist Twiggy spark eyes / star mark */}
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          <svg viewBox="0 0 48 48" className="h-[46%] w-[46%] text-[#251321]/85 drop-shadow-[0_1px_4px_rgba(255,244,230,0.6)]" fill="currentColor">
            <path d="M24 6C24.9 16.2 31.8 23.1 42 24C31.8 24.9 24.9 31.8 24 42C23.1 31.8 16.2 24.9 6 24C16.2 23.1 23.1 16.2 24 6Z" />
          </svg>
        </div>
      </motion.div>
    </div>
  );
}
