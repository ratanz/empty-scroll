export type DistanceUnitMode = "auto" | "cm" | "m" | "km";
export type ResolvedDistanceUnit = "cm" | "m" | "km" | "Mm";

/**
 * Standard CSS reference pixel density: 96 CSS px = 1 inch = 2.54 cm.
 */
export const PX_PER_CM = 96 / 2.54; // ~37.79527559 px/cm
export const PX_PER_M = PX_PER_CM * 100;
export const PX_PER_KM = PX_PER_M * 1000;

export interface FormattedDistance {
  value: string;
  unit: ResolvedDistanceUnit;
  rawCm: number;
}

/**
 * Resolves the appropriate metric unit and formats the scrolled pixel distance
 * with stable decimal precision so the central counter stays calm and readable.
 */
export function formatScrolledDistance(
  totalPx: number,
  mode: DistanceUnitMode = "auto"
): FormattedDistance {
  const safePx = Math.max(0, totalPx);
  const cm = safePx / PX_PER_CM;

  if (mode === "cm") {
    return {
      value: cm >= 1000 ? cm.toFixed(0) : cm.toFixed(1),
      unit: "cm",
      rawCm: cm,
    };
  }

  if (mode === "m") {
    const m = cm / 100;
    return {
      value: m >= 1000 ? m.toFixed(1) : m.toFixed(2),
      unit: "m",
      rawCm: cm,
    };
  }

  if (mode === "km") {
    const km = cm / 100_000;
    return {
      value: km >= 100 ? km.toFixed(2) : km.toFixed(3),
      unit: "km",
      rawCm: cm,
    };
  }

  // Auto-scaling: cm -> m -> km -> Mm
  if (cm < 100) {
    return {
      value: cm.toFixed(1),
      unit: "cm",
      rawCm: cm,
    };
  }

  const m = cm / 100;
  if (m < 1000) {
    return {
      value: m >= 100 ? m.toFixed(1) : m.toFixed(2),
      unit: "m",
      rawCm: cm,
    };
  }

  const km = m / 1000;
  if (km < 1000) {
    return {
      value: km >= 100 ? km.toFixed(1) : km.toFixed(2),
      unit: "km",
      rawCm: cm,
    };
  }

  const megameters = km / 1000;
  return {
    value: megameters.toFixed(2),
    unit: "Mm",
    rawCm: cm,
  };
}
