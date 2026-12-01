"use client";

import { forwardRef } from "react";
import { PX_PER_CM } from "@/lib/distance";

/**
 * Tile height represents exactly 10 cm in CSS pixels so repeating ticks
 * loop seamlessly via GPU translate3d without per-frame React renders.
 */
export const RULER_TILE_PX = PX_PER_CM * 10;

interface ScrollRulerProps {
  theme?: "dark" | "light";
}

/**
 * Minimal edge hairline scale that conveys physical scroll motion and
 * direction without adding visual clutter or dopamine noise.
 */
export const ScrollRuler = forwardRef<HTMLDivElement, ScrollRulerProps>(
  function ScrollRuler({ theme = "dark" }, ref) {
    const minorTick = PX_PER_CM;
    const isLight = theme === "light";

    const majorColor = isLight
      ? "rgba(15, 23, 42, 0.22)"
      : "rgba(255, 255, 255, 0.16)";
    const minorColor = isLight
      ? "rgba(15, 23, 42, 0.08)"
      : "rgba(255, 255, 255, 0.055)";

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-3 z-10 w-6 overflow-hidden opacity-75 sm:right-6"
      >
        <div
          ref={ref}
          className="w-full will-change-transform"
          style={{
            height: `calc(100vh + ${RULER_TILE_PX * 2}px)`,
            marginTop: `-${RULER_TILE_PX}px`,
            backgroundImage: `
              repeating-linear-gradient(
                to bottom,
                ${majorColor} 0px,
                ${majorColor} 1px,
                transparent 1px,
                transparent ${RULER_TILE_PX}px
              ),
              repeating-linear-gradient(
                to bottom,
                ${minorColor} 0px,
                ${minorColor} 1px,
                transparent 1px,
                transparent ${minorTick}px
              )
            `,
            backgroundSize: `14px ${RULER_TILE_PX}px, 7px ${minorTick}px`,
            backgroundPosition: "right top, right top",
            backgroundRepeat: "repeat-y, repeat-y",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
          }}
        />
      </div>
    );
  }
);
