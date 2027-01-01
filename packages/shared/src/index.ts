
/** Purpose: Threadhaven shared contracts — measurements, size chart,
 * grade rules, ease, and costing helpers shared by web, API clients,
 * and future mobile apps. Proprietary, Czerny Systems. */
export interface Measurements {
  bust: number; waist: number; hip: number; height: number;
  shoulder: number; neck: number; armLength: number; inseam: number;
  backLength: number; thigh: number;
}
export type GarmentType = "gown" | "dress" | "jacket" | "suit" | "skirt" | "blouse";
export type FitPreference = "close" | "tailored" | "relaxed" | "oversized";
export type OrderStatus = "consult" | "measured" | "cutting" | "sewing"
  | "fitting" | "finishing" | "ready" | "delivered";
export const SIZE_CHART = [
  { size: "00", bust: 31, waist: 24, hip: 34 }, { size: "0", bust: 32, waist: 25, hip: 35 },
  { size: "2", bust: 33, waist: 26, hip: 36 }, { size: "4", bust: 34, waist: 27, hip: 37 },
  { size: "6", bust: 35, waist: 28, hip: 38 }, { size: "8", bust: 36.5, waist: 29.5, hip: 39.5 },
  { size: "10", bust: 38, waist: 31, hip: 41 }, { size: "12", bust: 39.5, waist: 32.5, hip: 42.5 },
  { size: "14", bust: 41, waist: 34, hip: 44 }, { size: "16", bust: 43, waist: 36, hip: 46 },
  { size: "18", bust: 45, waist: 38, hip: 48 }, { size: "20", bust: 47, waist: 40, hip: 50 },
  { size: "22", bust: 49, waist: 42, hip: 52 }, { size: "24", bust: 51, waist: 44, hip: 54 },
  { size: "26", bust: 53, waist: 46, hip: 56 }, { size: "28", bust: 55, waist: 48, hip: 58 },
] as const;
export const GRADE_RULES: Record<string, number> = {
  bust: 1, waist: 1, hip: 1, shoulder: 0.25, neck: 0.125,
  armLength: 0.25, backLength: 0.25, thigh: 0.5, inseam: 0, height: 0,
};
export function gradeMeasurements(base: Measurements, steps: number): Measurements {
  const out = { ...base };
  (Object.keys(GRADE_RULES) as (keyof Measurements)[]).forEach((k) => {
    out[k] = Math.round((base[k] + GRADE_RULES[k] * steps) * 1000) / 1000;
  });
  return out;
}
export function recommendSize(m: Measurements): string {
  let best: string = SIZE_CHART[0].size; let bestScore = Infinity;
  for (const row of SIZE_CHART) {
    const score = 1.2 * Math.abs(row.bust - m.bust)
      + Math.abs(row.waist - m.waist) + Math.abs(row.hip - m.hip);
    if (score < bestScore) { bestScore = score; best = row.size; }
  }
  return best;
}
export const THREADHAVEN_VERSION = "1.0.0";
