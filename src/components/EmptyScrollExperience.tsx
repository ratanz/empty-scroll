"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { Logo } from "@/components/Logo";
import { LiquidGlassButton } from "@/components/LiquidGlassButton";
import { RULER_TILE_PX, ScrollRuler } from "@/components/ScrollRuler";
import {
  PX_PER_CM,
  formatScrolledDistance,
  type DistanceUnitMode,
  type FormattedDistance,
} from "@/lib/distance";
import { scrollSound } from "@/lib/scrollSound";

type ThemeMode = "dark" | "light";

const UNIT_OPTIONS: { id: DistanceUnitMode; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "cm", label: "cm" },
  { id: "m", label: "m" },
  { id: "km", label: "km" },
];

const SPACER_HEIGHT_PX = 12000;
const SOUND_STEP_PX = PX_PER_CM * 0.75; // ~28.3 px per tactile detent tick

export function EmptyScrollExperience() {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [isSoundEnabled, setIsSoundEnabled] = useState(false); // Default off
  const [unitMode, setUnitMode] = useState<DistanceUnitMode>("auto");
  const [display, setDisplay] = useState<FormattedDistance>(() =>
    formatScrolledDistance(0, "auto")
  );
  const [isScrolling, setIsScrolling] = useState(false);
  const [isAtZero, setIsAtZero] = useState(true);
  const [cardSheen, setCardSheen] = useState({ x: 50, y: 18, active: false });

  // Authoritative scroll distance in CSS pixels (clamped >= 0).
  const totalPxRef = useRef(0);
  const prevWrappedScrollRef = useRef(0);
  const soundAccumulatorRef = useRef(0);
  const isSoundEnabledRef = useRef(false);
  const unitModeRef = useRef<DistanceUnitMode>("auto");
  const lenisRef = useRef<Lenis | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetAnimRef = useRef<number | null>(null);

  // Subtle spring rubber-band feedback when trying to scroll above 0.
  const nudgeRaw = useMotionValue(0);
  const cardNudgeY = useSpring(nudgeRaw, {
    stiffness: 420,
    damping: 26,
    mass: 0.6,
  });

  const isLight = theme === "light";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      isSoundEnabledRef.current = next;
      soundAccumulatorRef.current = 0;
      if (next) {
        scrollSound.unlockAndConfirm();
      }
      return next;
    });
  }, []);

  const syncVisuals = useCallback((px: number, mode: DistanceUnitMode) => {
    if (rulerRef.current) {
      const offset = px % RULER_TILE_PX;
      rulerRef.current.style.transform = `translate3d(0, ${-offset}px, 0)`;
    }

    const next = formatScrolledDistance(px, mode);
    setDisplay((prev) =>
      prev.value === next.value && prev.unit === next.unit ? prev : next
    );
    const nextAtZero = px < 0.5;
    setIsAtZero((prev) => (prev === nextAtZero ? prev : nextAtZero));
  }, []);

  const cancelResetAnimation = useCallback(() => {
    if (resetAnimRef.current !== null) {
      cancelAnimationFrame(resetAnimRef.current);
      resetAnimRef.current = null;
    }
  }, []);

  const handleReset = useCallback(() => {
    cancelResetAnimation();
    soundAccumulatorRef.current = 0;
    const startPx = totalPxRef.current;
    if (startPx <= 0.1) {
      totalPxRef.current = 0;
      syncVisuals(0, unitModeRef.current);
      return;
    }

    const durationMs = 460;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const currentPx = startPx * (1 - eased);
      totalPxRef.current = currentPx;
      syncVisuals(currentPx, unitModeRef.current);

      if (t < 1) {
        resetAnimRef.current = requestAnimationFrame(step);
      } else {
        totalPxRef.current = 0;
        syncVisuals(0, unitModeRef.current);
        resetAnimRef.current = null;
      }
    };

    resetAnimRef.current = requestAnimationFrame(step);
  }, [cancelResetAnimation, syncVisuals]);

  const handleUnitChange = useCallback(
    (nextMode: DistanceUnitMode) => {
      unitModeRef.current = nextMode;
      setUnitMode(nextMode);
      syncVisuals(totalPxRef.current, nextMode);
    },
    [syncVisuals]
  );

  useEffect(() => {
    window.scrollTo(0, 0);

    const lenis = new Lenis({
      infinite: true,
      smoothWheel: true,
      syncTouch: true,
      lerp: 0.085,
      wheelMultiplier: 1,
      touchMultiplier: 1.15,
      autoRaf: true,
    });

    lenisRef.current = lenis;
    prevWrappedScrollRef.current = lenis.scroll;

    const unsubscribe = lenis.on("scroll", (instance) => {
      const current = instance.scroll;
      const limit = instance.limit;

      let delta = current - prevWrappedScrollRef.current;
      if (limit > 0) {
        if (delta > limit / 2) delta -= limit;
        else if (delta < -limit / 2) delta += limit;
      }
      prevWrappedScrollRef.current = current;

      if (Math.abs(delta) < 0.01) return;

      cancelResetAnimation();

      const prevTotal = totalPxRef.current;
      const nextTotal = Math.max(0, prevTotal + delta);

      // Gentle upward rubber-band when already at 0 and scrolling up.
      if (nextTotal === 0 && delta < -0.5) {
        nudgeRaw.set(Math.max(-6, delta * 0.12));
        requestAnimationFrame(() => nudgeRaw.set(0));
      }

      // Tactile Web Audio scroll detent ticks when sound is enabled.
      if (isSoundEnabledRef.current) {
        if (prevTotal > 0 && nextTotal === 0) {
          soundAccumulatorRef.current = 0;
          scrollSound.playZeroStop();
        } else if (nextTotal > 0) {
          soundAccumulatorRef.current += delta;
          if (Math.abs(soundAccumulatorRef.current) >= SOUND_STEP_PX) {
            const dir: 1 | -1 = soundAccumulatorRef.current > 0 ? 1 : -1;
            const intensity = Math.min(1, Math.abs(delta) / 55);
            scrollSound.playTick(dir, intensity);
            soundAccumulatorRef.current %= SOUND_STEP_PX;
          }
        } else {
          soundAccumulatorRef.current = 0;
        }
      }

      totalPxRef.current = nextTotal;
      syncVisuals(nextTotal, unitModeRef.current);

      setIsScrolling(true);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        setIsScrolling(false);
      }, 180);
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "r" || e.key === "R") {
        handleReset();
      } else if (e.key === "m" || e.key === "M") {
        toggleSound();
      } else if (e.key === "t" || e.key === "T") {
        toggleTheme();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      cancelResetAnimation();
      unsubscribe();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [
    cancelResetAnimation,
    handleReset,
    nudgeRaw,
    syncVisuals,
    toggleSound,
    toggleTheme,
  ]);

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-clip transition-colors duration-350 ${
        isLight ? "bg-[#eef2f8]" : "bg-[#020306]"
      }`}
    >
      {/* Calm atmospheric backdrop behind Liquid Glass surfaces */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="animate-ambient-a absolute -top-[18%] left-[12%] h-[58vw] max-h-[680px] w-[58vw] max-w-[680px] rounded-full blur-[135px] transition-opacity duration-500"
          style={{
            opacity: isLight ? 0.72 : 0.42,
            background: isLight
              ? "radial-gradient(circle, rgba(120, 174, 250, 0.34) 0%, rgba(165, 200, 255, 0.14) 48%, transparent 74%)"
              : "radial-gradient(circle, rgba(46, 80, 148, 0.14) 0%, rgba(28, 52, 102, 0.05) 48%, transparent 74%)",
          }}
        />
        <div
          className="animate-ambient-b absolute -bottom-[20%] right-[10%] h-[54vw] max-h-[640px] w-[54vw] max-w-[640px] rounded-full blur-[140px] transition-opacity duration-500"
          style={{
            opacity: isLight ? 0.68 : 0.38,
            background: isLight
              ? "radial-gradient(circle, rgba(186, 198, 255, 0.34) 0%, rgba(160, 182, 238, 0.14) 50%, transparent 76%)"
              : "radial-gradient(circle, rgba(74, 92, 158, 0.12) 0%, rgba(44, 58, 108, 0.04) 50%, transparent 76%)",
          }}
        />
        {/* Subtle radial vignette for calm center focus */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: isLight
              ? "radial-gradient(circle at 50% 48%, transparent 22%, rgba(226, 233, 245, 0.58) 100%)"
              : "radial-gradient(circle at 50% 48%, transparent 18%, rgba(2, 3, 6, 0.82) 100%)",
          }}
        />
      </div>

      {/* Subtle GPU-driven edge scale */}
      <ScrollRuler ref={rulerRef} theme={theme} />

      {/* Top minimal Liquid Glass bar: Logo pill + Sound & Theme toggles */}
      <header className="pointer-events-none fixed inset-x-0 top-[max(1.25rem,env(safe-area-inset-top))] z-20 flex items-center justify-between px-5 sm:top-6 sm:px-7">
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass-pill pointer-events-auto rounded-full px-3.5 py-1.5"
        >
          <Logo isScrolling={isScrolling} theme={theme} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto flex items-center gap-2"
        >
          {/* Sound mute / unmute button (off by default) */}
          <LiquidGlassButton
            theme={theme}
            onClick={toggleSound}
            ariaLabel={
              isSoundEnabled ? "Mute scrolling sound" : "Enable scrolling sound"
            }
            title={
              isSoundEnabled
                ? "Mute scroll sound (M)"
                : "Turn on scroll sound (M)"
            }
            className="h-9 w-9 !px-0 !py-0"
          >
            <span className="relative flex items-center justify-center">
              {isSoundEnabled ? (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <path
                    d="M3.5 8.25H6.2L10.25 4.75V15.25L6.2 11.75H3.5C3.08579 11.75 2.75 11.4142 2.75 11V9C2.75 8.58579 3.08579 8.25 3.5 8.25Z"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13.2 7.35C14.05 8.1 14.5 9.02 14.5 10C14.5 10.98 14.05 11.9 13.2 12.65"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                  <path
                    d="M15.35 5.35C16.68 6.58 17.35 8.13 17.35 10C17.35 11.87 16.68 13.42 15.35 14.65"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4 opacity-65"
                >
                  <path
                    d="M3.5 8.25H6.2L10.25 4.75V15.25L6.2 11.75H3.5C3.08579 11.75 2.75 11.4142 2.75 11V9C2.75 8.58579 3.08579 8.25 3.5 8.25Z"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13.3 7.8L17.2 12.2M17.2 7.8L13.3 12.2"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </span>
          </LiquidGlassButton>

          {/* Dark / Light mode toggle button */}
          <LiquidGlassButton
            theme={theme}
            onClick={toggleTheme}
            ariaLabel={
              isLight ? "Switch to dark mode" : "Switch to light mode"
            }
            title={isLight ? "Dark mode (T)" : "Light mode (T)"}
            className="h-9 w-9 !px-0 !py-0"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isLight ? (
                <motion.svg
                  key="moon"
                  initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
                  transition={{ duration: 0.2 }}
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <path
                    d="M15.9 12.45A6.25 6.25 0 0 1 7.55 4.1a6.25 6.25 0 1 0 8.35 8.35Z"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              ) : (
                <motion.svg
                  key="sun"
                  initial={{ opacity: 0, rotate: 35, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -35, scale: 0.7 }}
                  transition={{ duration: 0.2 }}
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <circle
                    cx="10"
                    cy="10"
                    r="3.2"
                    stroke="currentColor"
                    strokeWidth="1.45"
                  />
                  <path
                    d="M10 2.75V4.3M10 15.7V17.25M17.25 10H15.7M4.3 10H2.75M15.13 4.87L14.03 5.97M5.97 14.03L4.87 15.13M15.13 15.13L14.03 14.03M5.97 5.97L4.87 4.87"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </motion.svg>
              )}
            </AnimatePresence>
          </LiquidGlassButton>
        </motion.div>
      </header>

      {/* Center Liquid Glass distance readout */}
      <main className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-6">
        <motion.section
          aria-label="Distance scrolled"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{ y: cardNudgeY }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            setCardSheen({ x, y, active: true });
          }}
          onPointerLeave={() =>
            setCardSheen((prev) => ({ ...prev, active: false }))
          }
          className="liquid-glass-surface pointer-events-auto relative flex w-full max-w-[440px] flex-col items-center overflow-hidden rounded-[38px] px-8 py-10 text-center select-none sm:px-12 sm:py-12"
        >
          {/* Specular pointer sheen inside the glass lens */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: cardSheen.active ? 1 : 0,
              background: `radial-gradient(240px circle at ${cardSheen.x}% ${cardSheen.y}%, ${
                isLight ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.075)"
              }, transparent 68%)`,
            }}
          />

          {/* Quiet status caption */}
          <div className="relative z-10 mb-4 flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                isScrolling
                  ? isLight
                    ? "scale-125 bg-sky-500 shadow-[0_0_10px_rgba(14,165,233,0.6)]"
                    : "scale-125 bg-sky-200 shadow-[0_0_10px_rgba(186,230,253,0.8)]"
                  : isLight
                    ? "bg-slate-900/25"
                    : "bg-white/25"
              }`}
            />
            <span
              className={`text-[11px] font-medium tracking-[0.16em] uppercase transition-colors duration-300 ${
                isLight ? "text-slate-600/80" : "text-white/42"
              }`}
            >
              distance scrolled
            </span>
          </div>

          {/* Primary numeric counter + unit */}
          <div className="relative z-10 flex items-baseline justify-center gap-3">
            <span
              aria-live="polite"
              className={`font-sans text-[clamp(3.15rem,14vw,4.5rem)] leading-none font-semibold tracking-[-0.045em] tabular-nums transition-colors duration-300 sm:text-[5rem] ${
                isLight
                  ? "text-slate-950 drop-shadow-[0_2px_18px_rgba(255,255,255,0.5)]"
                  : "text-white/95 drop-shadow-[0_2px_24px_rgba(255,255,255,0.08)]"
              }`}
            >
              {display.value}
            </span>

            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={display.unit}
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className={`inline-block min-w-[2ch] text-left text-2xl font-medium tracking-[-0.02em] transition-colors duration-300 sm:text-[1.75rem] ${
                  isLight ? "text-slate-600" : "text-white/55"
                }`}
              >
                {display.unit}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Minimalist anti-dopamine subtext */}
          <p
            className={`relative z-10 mt-5 text-[13px] font-normal tracking-[-0.01em] transition-colors duration-300 ${
              isLight ? "text-slate-600/80" : "text-white/38"
            }`}
          >
            {isAtZero
              ? "scroll endlessly into nothing"
              : "scrolled through nothing · scroll up to rewind"}
          </p>
        </motion.section>
      </main>

      {/* Bottom floating Liquid Glass control dock */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-[max(1.75rem,env(safe-area-inset-bottom))] z-20 flex justify-center px-5">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass-pill pointer-events-auto flex items-center gap-2 rounded-full p-1.5"
        >
          {/* Segmented Liquid Glass unit switcher */}
          <div
            role="group"
            aria-label="Distance unit"
            className="flex items-center gap-0.5"
          >
            {UNIT_OPTIONS.map((option) => {
              const active = unitMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleUnitChange(option.id)}
                  className={`relative cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium tracking-[-0.01em] transition-colors duration-200 ${
                    active
                      ? isLight
                        ? "text-slate-950"
                        : "text-white"
                      : isLight
                        ? "text-slate-600 hover:text-slate-900"
                        : "text-white/45 hover:text-white/80"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="active-unit-glass"
                      transition={{
                        type: "spring",
                        stiffness: 480,
                        damping: 34,
                      }}
                      className="liquid-glass-active-segment absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10">{option.label}</span>
                </button>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className={`h-4 w-px transition-colors duration-300 ${
              isLight ? "bg-slate-900/12" : "bg-white/12"
            }`}
          />

          <LiquidGlassButton
            theme={theme}
            onClick={handleReset}
            disabled={isAtZero}
            ariaLabel="Reset scrolled distance to zero"
            title="Reset distance (R)"
          >
            Reset
          </LiquidGlassButton>
        </motion.div>
      </footer>

      {/* Endless loop scroll surface driven by Lenis */}
      <div
        aria-hidden="true"
        style={{ height: `${SPACER_HEIGHT_PX}px` }}
        className="w-full"
      />
    </div>
  );
}
