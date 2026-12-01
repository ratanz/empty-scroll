"use client";

import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";

interface LiquidGlassButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
  theme?: "dark" | "light";
  className?: string;
}

/**
 * Tactile Apple Liquid Glass pill button with pointer-reactive specular sheen
 * and crisp spring press physics.
 */
export function LiquidGlassButton({
  children,
  onClick,
  disabled = false,
  ariaLabel,
  title,
  theme = "dark",
  className = "",
}: LiquidGlassButtonProps) {
  const [sheen, setSheen] = useState({ x: 50, y: 20, active: false });
  const isLight = theme === "light";

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={(e) => {
        if (disabled) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setSheen({ x, y, active: true });
      }}
      onPointerLeave={() => setSheen((prev) => ({ ...prev, active: false }))}
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={{ type: "spring", stiffness: 540, damping: 32, mass: 0.7 }}
      className={`liquid-glass-btn relative inline-flex cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-full px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] disabled:cursor-default disabled:opacity-35 ${
        isLight ? "text-slate-900/90" : "text-white/90"
      } ${className}`}
    >
      {/* Pointer-following specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: sheen.active && !disabled ? 1 : 0,
          background: `radial-gradient(64px circle at ${sheen.x}% ${sheen.y}%, ${
            isLight ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.11)"
          }, transparent 70%)`,
        }}
      />
      <span className="relative z-10 flex items-center gap-1.5">{children}</span>
    </motion.button>
  );
}
