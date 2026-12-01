"use client";

import { useId } from "react";
import { motion } from "framer-motion";

interface LogoProps {
  /** Subtle scroll activity pulse */
  isScrolling?: boolean;
  /** Visual color theme */
  theme?: "dark" | "light";
}

/**
 * Custom Liquid Glass emblem + wordmark for empty-scroll:
 * a translucent squircle enclosing a continuous vertical scroll loop and bead.
 */
export function Logo({ isScrolling = false, theme = "dark" }: LogoProps) {
  const id = useId();
  const rimGrad = `rim-${id}`;
  const innerGrad = `inner-${id}`;
  const trackGrad = `track-${id}`;
  const beadGlow = `bead-${id}`;

  const isLight = theme === "light";
  const primaryColor = isLight ? "#0f172a" : "#ffffff";

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 items-center justify-center">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="h-8 w-8 overflow-visible"
        >
          <defs>
            <linearGradient
              id={rimGrad}
              x1="4"
              y1="2"
              x2="32"
              y2="34"
              gradientUnits="userSpaceOnUse"
            >
              <stop
                offset="0%"
                stopColor={isLight ? "#ffffff" : "#ffffff"}
                stopOpacity={isLight ? "0.95" : "0.62"}
              />
              <stop
                offset="44%"
                stopColor={isLight ? "#94a3b8" : "#9dc2f0"}
                stopOpacity={isLight ? "0.42" : "0.24"}
              />
              <stop
                offset="100%"
                stopColor={isLight ? "#cbd5e1" : "#ffffff"}
                stopOpacity={isLight ? "0.7" : "0.32"}
              />
            </linearGradient>

            <linearGradient
              id={innerGrad}
              x1="6"
              y1="4"
              x2="30"
              y2="32"
              gradientUnits="userSpaceOnUse"
            >
              <stop
                offset="0%"
                stopColor={isLight ? "#ffffff" : "#ffffff"}
                stopOpacity={isLight ? "0.75" : "0.14"}
              />
              <stop
                offset="55%"
                stopColor={isLight ? "#ffffff" : "#0b0f19"}
                stopOpacity={isLight ? "0.35" : "0.35"}
              />
              <stop
                offset="100%"
                stopColor={isLight ? "#e2e8f0" : "#8fb8f0"}
                stopOpacity={isLight ? "0.55" : "0.1"}
              />
            </linearGradient>

            <linearGradient
              id={trackGrad}
              x1="18"
              y1="8"
              x2="18"
              y2="28"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.14" />
              <stop offset="50%" stopColor={primaryColor} stopOpacity="0.72" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.14" />
            </linearGradient>

            <radialGradient id={beadGlow} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.9" />
              <stop
                offset="65%"
                stopColor={isLight ? "#475569" : "#b8dcff"}
                stopOpacity="0.55"
              />
              <stop
                offset="100%"
                stopColor={isLight ? "#64748b" : "#9ecbff"}
                stopOpacity="0"
              />
            </radialGradient>
          </defs>

          {/* Outer frosted squircle */}
          <rect
            x="2"
            y="2"
            width="32"
            height="32"
            rx="10"
            fill={`url(#${innerGrad})`}
            stroke={`url(#${rimGrad})`}
            strokeWidth="1.2"
          />

          {/* Continuous inner capsule track */}
          <rect
            x="13.25"
            y="7.75"
            width="9.5"
            height="20.5"
            rx="4.75"
            stroke={`url(#${trackGrad})`}
            strokeWidth="1.35"
            strokeOpacity="0.85"
          />

          {/* Subtle liquid bead that breathes gently when scrolling */}
          <motion.circle
            cx="18"
            cy="18"
            r="2.6"
            fill={primaryColor}
            animate={{
              cy: isScrolling ? [14.5, 21.5, 18] : 18,
              scale: isScrolling ? 1.12 : 1,
            }}
            transition={{
              duration: 0.9,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
          <circle
            cx="18"
            cy="18"
            r="5"
            fill={`url(#${beadGlow})`}
            opacity={isLight ? "0.2" : "0.3"}
          />
        </svg>
      </div>

      <span
        className={`text-[14.5px] font-medium tracking-[-0.02em] transition-colors duration-300 ${
          isLight ? "text-slate-900/90" : "text-white/92"
        }`}
      >
        empty-scroll
      </span>
    </div>
  );
}
