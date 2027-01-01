/**
 * Purpose: Threadhaven domain engine. Every number the studio shows is
 * computed here from data: virtual-mannequin geometry, pattern grading,
 * ease and fit analysis, fabric yardage, project costing, pricing,
 * inventory reorder math, scheduling conflicts, order state, funny
 * notifications, and icon mood. No hard-coded answers in the UI.
 */

// ===== Types =====
export interface Measurements {
  bust: number; waist: number; hip: number; height: number;
  shoulder: number; neck: number; armLength: number; inseam: number;
  backLength: number; thigh: number;
}
export type GarmentType = "gown" | "dress" | "jacket" | "suit" | "skirt" | "blouse";
export type FitPreference = "close" | "tailored" | "relaxed" | "oversized";

// ===== Constants =====
export const CM_PER_INCH = 2.54;
export const MEASUREMENT_RANGES: Record<keyof Measurements, [number, number]> = {
  bust: [28, 70], waist: [20, 64], hip: [30, 74], height: [54, 80],
  shoulder: [12, 24], neck: [11, 22], armLength: [18, 32], inseam: [22, 40],
  backLength: [13, 22], thigh: [16, 36],
};
/** Wearing ease (inches) added to body measures by garment and fit. */
export const EASE_TABLE: Record<GarmentType, Record<FitPreference, { bust: number; waist: number; hip: number }>> = {
  gown:    { close: { bust: 1, waist: 0.5, hip: 1.5 }, tailored: { bust: 2, waist: 1, hip: 2.5 }, relaxed: { bust: 3, waist: 2, hip: 4 }, oversized: { bust: 5, waist: 4, hip: 6 } },
  dress:   { close: { bust: 1.5, waist: 0.75, hip: 2 }, tailored: { bust: 2.5, waist: 1.5, hip: 3 }, relaxed: { bust: 4, waist: 2.5, hip: 4.5 }, oversized: { bust: 6, waist: 5, hip: 7 } },
  jacket:  { close: { bust: 2.5, waist: 2, hip: 2.5 }, tailored: { bust: 4, waist: 3.5, hip: 4 }, relaxed: { bust: 6, waist: 5.5, hip: 6 }, oversized: { bust: 8, waist: 8, hip: 8 } },
  suit:    { close: { bust: 2, waist: 1.5, hip: 2 }, tailored: { bust: 3.5, waist: 3, hip: 3.5 }, relaxed: { bust: 5, waist: 4.5, hip: 5 }, oversized: { bust: 7, waist: 7, hip: 7 } },
  skirt:   { close: { bust: 0, waist: 0.5, hip: 1.5 }, tailored: { bust: 0, waist: 1, hip: 2.5 }, relaxed: { bust: 0, waist: 1.5, hip: 4 }, oversized: { bust: 0, waist: 3, hip: 6 } },
  blouse:  { close: { bust: 2, waist: 2, hip: 2 }, tailored: { bust: 3.5, waist: 3.5, hip: 3.5 }, relaxed: { bust: 5.5, waist: 5.5, hip: 5.5 }, oversized: { bust: 8, waist: 8, hip: 8 } },
};
/** Standard size chart (inches), the grading anchor for ready patterns. */
export const SIZE_CHART = [
  { size: "00", bust: 31, waist: 24, hip: 34 }, { size: "0", bust: 32, waist: 25, hip: 35 },
  { size: "2", bust: 33, waist: 26, hip: 36 }, { size: "4", bust: 34, waist: 27, hip: 37 },
  { size: "6", bust: 35, waist: 28, hip: 38 }, { size: "8", bust: 36.5, waist: 29.5, hip: 39.5 },
  { size: "10", bust: 38, waist: 31, hip: 41 }, { size: "12", bust: 39.5, waist: 32.5, hip: 42.5 },
  { size: "14", bust: 41, waist: 34, hip: 44 }, { size: "16", bust: 43, waist: 36, hip: 46 },
  { size: "18", bust: 45, waist: 38, hip: 48 }, { size: "20", bust: 47, waist: 40, hip: 50 },
  { size: "22", bust: 49, waist: 42, hip: 52 }, { size: "24", bust: 51, waist: 44, hip: 54 },
  { size: "26", bust: 53, waist: 46, hip: 56 }, { size: "28", bust: 55, waist: 48, hip: 58 },
];
/** Grade increments per size step at each pattern point (inches). */
export const GRADE_RULES: Record<string, number> = {
  bust: 1, waist: 1, hip: 1, shoulder: 0.25, neck: 0.125, armLength: 0.25,
  backLength: 0.25, thigh: 0.5, inseam: 0, height: 0,
};

// ===== Core Logic: measurements, sizing, grading =====
export const inchesToCm = (inches: number) => inches * CM_PER_INCH;
export const cmToInches = (cm: number) => cm / CM_PER_INCH;
export const clampMeasurement = (key: keyof Measurements, value: number) => {
  const [lo, hi] = MEASUREMENT_RANGES[key];
  return Math.min(hi, Math.max(lo, value));
};
export function validateMeasurements(m: Measurements): string[] {
  const issues: string[] = [];
  (Object.keys(MEASUREMENT_RANGES) as (keyof Measurements)[]).forEach((k) => {
    const [lo, hi] = MEASUREMENT_RANGES[k];
    if (m[k] < lo || m[k] > hi) issues.push(`${k} ${m[k]}in is outside the plausible ${lo}–${hi}in range`);
  });
  if (m.waist > m.bust + 12) issues.push("waist exceeds bust by over 12in — re-measure before cutting");
  if (m.inseam > m.height * 0.62) issues.push("inseam is unusually long for this height — re-measure");
  return issues;
}
/** Nearest chart size by weighted distance; bust leads for bodice garments. */
export function recommendSize(m: Measurements, garment: GarmentType = "dress") {
  const weights = garment === "skirt" ? { bust: 0.2, waist: 1.2, hip: 1.4 }
    : garment === "jacket" || garment === "suit" ? { bust: 1.4, waist: 0.8, hip: 0.6 }
    : { bust: 1.2, waist: 1, hip: 1 };
  let best = SIZE_CHART[0]; let bestScore = Infinity;
  for (const row of SIZE_CHART) {
    const score = weights.bust * Math.abs(row.bust - m.bust)
      + weights.waist * Math.abs(row.waist - m.waist)
      + weights.hip * Math.abs(row.hip - m.hip);
    if (score < bestScore) { bestScore = score; best = row; }
  }
  return { size: best.size, chart: best, score: Math.round(bestScore * 100) / 100,
    betweenSizes: bestScore > 2.5 };
}
/** Grade a base measurement set up/down N size steps using GRADE_RULES. */
export function gradeMeasurements(base: Measurements, steps: number): Measurements {
  const out = { ...base };
  (Object.keys(GRADE_RULES) as (keyof Measurements)[]).forEach((k) => {
    out[k] = Math.round((base[k] + GRADE_RULES[k] * steps) * 1000) / 1000;
  });
  return out;
}
/** Full graded run across the chart from a fitted base size. */
export function gradedRun(base: Measurements, baseSize: string) {
  const baseIdx = SIZE_CHART.findIndex((r) => r.size === baseSize);
  return SIZE_CHART.map((row, i) => ({
    size: row.size, measurements: gradeMeasurements(base, i - (baseIdx < 0 ? 0 : baseIdx)),
  }));
}

// ===== Core Logic: ease and fit =====
export function garmentMeasures(m: Measurements, garment: GarmentType, fit: FitPreference) {
  const e = EASE_TABLE[garment][fit];
  return { bust: m.bust + e.bust, waist: m.waist + e.waist, hip: m.hip + e.hip, ease: e };
}
export interface FitWarning { zone: string; level: "ok" | "snug" | "tight" | "loose"; message: string; }
export function fitWarnings(m: Measurements, garment: GarmentType, fit: FitPreference,
  fabricStretchPct = 0): FitWarning[] {
  const g = garmentMeasures(m, garment, fit);
  const zones: [string, number, number][] = [["bust", g.bust, m.bust], ["waist", g.waist, m.waist], ["hip", g.hip, m.hip]];
  return zones.filter(([z]) => !(garment === "skirt" && z === "bust")).map(([zone, gm, bm]) => {
    const effectiveEase = gm - bm + (bm * fabricStretchPct) / 100;
    if (effectiveEase < 0.5) return { zone, level: "tight" as const, message: `${zone}: only ${effectiveEase.toFixed(2)}in effective ease — seams will strain; add ease or choose stretch fabric` };
    if (effectiveEase < 1.25) return { zone, level: "snug" as const, message: `${zone}: ${effectiveEase.toFixed(2)}in ease — close fit, confirm client comfort sitting and breathing` };
    if (effectiveEase > 7) return { zone, level: "loose" as const, message: `${zone}: ${effectiveEase.toFixed(2)}in ease — garment will float; consider taking in` };
    return { zone, level: "ok" as const, message: `${zone}: ${effectiveEase.toFixed(2)}in ease — within the tailored comfort band` };
  });
}
/** Dart intake needed to shape waist from bust/hip (inches, total). */
export function dartIntake(m: Measurements) {
  const bustToWaist = Math.max(0, m.bust - m.waist);
  const hipToWaist = Math.max(0, m.hip - m.waist);
  return {
    frontDart: Math.round(bustToWaist * 0.18 * 100) / 100,
    backDart: Math.round(hipToWaist * 0.22 * 100) / 100,
    sideSeam: Math.round((bustToWaist + hipToWaist) * 0.16 * 100) / 100,
  };
}

// ===== Core Logic: virtual mannequin geometry =====
export interface MannequinGeometry {
  viewBox: string; bodyPath: string; garmentPath: string;
  bustY: number; waistY: number; hipY: number; hemY: number;
  bustHalf: number; waistHalf: number; hipHalf: number; shoulderHalf: number;
  centerX: number; headR: number; neckHalf: number;
}
/**
 * Morph a symmetric SVG body from measurements. Circumferences become
 * half-widths through an ellipse approximation (width ≈ C/π × 1.18 for a
 * front silhouette); vertical landmarks scale with height and back length.
 */
export function mannequinGeometry(m: Measurements, garment: GarmentType,
  fit: FitPreference, hemFraction = 0.92): MannequinGeometry {
  const W = 320, H = 560, cx = W / 2;
  const scale = 460 / m.height; // px per inch of height in the drawing
  const half = (circ: number) => (circ / Math.PI) * 1.18 * scale * 0.62;
  const bustHalf = half(m.bust), waistHalf = half(m.waist), hipHalf = half(m.hip);
  const shoulderHalf = (m.shoulder / 2) * scale * 0.92;
  const neckHalf = (m.neck / Math.PI) * scale * 0.5;
  const topY = 58;
  const shoulderY = topY + 26;
  const bustY = shoulderY + m.backLength * scale * 0.42;
  const waistY = shoulderY + m.backLength * scale;
  const hipY = waistY + 7.5 * scale;
  const hemY = topY + (H - topY - 14) * hemFraction;
  const kneeY = hipY + (hemY - hipY) * 0.55;
  const legHalf = Math.max(10, half(m.thigh) * 0.72);
  const p = (x: number, y: number) => `${(cx + x).toFixed(1)},${y.toFixed(1)}`;
  const bodyPath = [
    `M ${p(-neckHalf, topY)}`,
    `C ${p(-shoulderHalf * 0.7, topY + 8)} ${p(-shoulderHalf, shoulderY - 4)} ${p(-shoulderHalf, shoulderY + 6)}`,
    `C ${p(-shoulderHalf * 0.96, bustY - 14)} ${p(-bustHalf, bustY - 8)} ${p(-bustHalf, bustY + 8)}`,
    `C ${p(-bustHalf * 0.94, (bustY + waistY) / 2)} ${p(-waistHalf, waistY - 10)} ${p(-waistHalf, waistY + 6)}`,
    `C ${p(-waistHalf * 1.04, (waistY + hipY) / 2)} ${p(-hipHalf, hipY - 12)} ${p(-hipHalf, hipY + 10)}`,
    `C ${p(-hipHalf * 0.92, kneeY)} ${p(-legHalf - 6, kneeY + 30)} ${p(-legHalf - 4, hemY)}`,
    `L ${p(-4, hemY)} L ${p(-3, hipY + 26)} L ${p(3, hipY + 26)} L ${p(4, hemY)} L ${p(legHalf + 4, hemY)}`,
    `C ${p(legHalf + 6, kneeY + 30)} ${p(hipHalf * 0.92, kneeY)} ${p(hipHalf, hipY + 10)}`,
    `C ${p(hipHalf, hipY - 12)} ${p(waistHalf * 1.04, (waistY + hipY) / 2)} ${p(waistHalf, waistY + 6)}`,
    `C ${p(waistHalf, waistY - 10)} ${p(bustHalf * 0.94, (bustY + waistY) / 2)} ${p(bustHalf, bustY + 8)}`,
    `C ${p(bustHalf, bustY - 8)} ${p(shoulderHalf * 0.96, bustY - 14)} ${p(shoulderHalf, shoulderY + 6)}`,
    `C ${p(shoulderHalf, shoulderY - 4)} ${p(shoulderHalf * 0.7, topY + 8)} ${p(neckHalf, topY)}`,
    `C ${p(neckHalf * 0.5, topY + 10)} ${p(-neckHalf * 0.5, topY + 10)} ${p(-neckHalf, topY)} Z`,
  ].join(" ");
  const g = garmentMeasures(m, garment, fit);
  const gb = half(g.bust) + 3, gw = half(g.waist) + 3, gh = half(g.hip) + 3;
  const gTop = garment === "skirt" ? waistY - 4 : shoulderY + 2;
  const gHem = garment === "jacket" || garment === "blouse" ? hipY + 18
    : garment === "skirt" ? kneeY : hemY - 6;
  const flare = garment === "gown" ? 46 : garment === "dress" ? 26 : garment === "skirt" ? 18 : 4;
  const garmentPath = [
    `M ${p(-(garment === "skirt" ? gw : shoulderHalf + 3), gTop)}`,
    garment === "skirt" ? "" : `C ${p(-gb, bustY - 10)} ${p(-gb, bustY + 8)} ${p(-gw, waistY)}`,
    `C ${p(-gw, waistY + 8)} ${p(-gh, hipY - 8)} ${p(-gh, hipY + 12)}`,
    `C ${p(-(gh + flare * 0.5), (hipY + gHem) / 2)} ${p(-(gh + flare), gHem - 16)} ${p(-(gh + flare), gHem)}`,
    `Q ${p(0, gHem + 10)} ${p(gh + flare, gHem)}`,
    `C ${p(gh + flare, gHem - 16)} ${p(gh + flare * 0.5, (hipY + gHem) / 2)} ${p(gh, hipY + 12)}`,
    `C ${p(gh, hipY - 8)} ${p(gw, waistY + 8)} ${p(gw, waistY)}`,
    garment === "skirt" ? `L ${p(gw, gTop)}` : `C ${p(gb, bustY + 8)} ${p(gb, bustY - 10)} ${p(shoulderHalf + 3, gTop)}`,
    `Q ${p(0, gTop + (garment === "skirt" ? 4 : 22))} ${p(-(garment === "skirt" ? gw : shoulderHalf + 3), gTop)} Z`,
  ].join(" ");
  return { viewBox: `0 0 ${W} ${H}`, bodyPath, garmentPath, bustY, waistY, hipY,
    hemY: gHem, bustHalf, waistHalf, hipHalf, shoulderHalf, centerX: cx,
    headR: 24, neckHalf };
}

// ===== Core Logic: fabric yardage =====
export interface YardageInput {
  garment: GarmentType; measurements: Measurements; fabricWidthIn: number;
  shrinkagePct?: number; patternRepeatIn?: number; nap?: boolean; lining?: boolean;
}
const BASE_YARDS_45: Record<GarmentType, number> = {
  gown: 5.5, dress: 3.25, jacket: 2.25, suit: 3.5, skirt: 1.75, blouse: 1.75,
};
export function fabricYardage(input: YardageInput) {
  const sizeFactor = Math.max(0.85, (input.measurements.bust + input.measurements.hip) / 76);
  const widthFactor = 45 / input.fabricWidthIn;
  let yards = BASE_YARDS_45[input.garment] * sizeFactor * Math.pow(widthFactor, 0.82);
  if (input.nap) yards *= 1.12;
  if (input.patternRepeatIn && input.patternRepeatIn > 0) yards += (input.patternRepeatIn * 6) / 36;
  yards *= 1 + (input.shrinkagePct ?? 0) / 100;
  const rounded = Math.ceil(yards * 8) / 8; // buy to the nearest eighth yard
  return { yards: Math.round(yards * 100) / 100, buyYards: rounded,
    liningYards: input.lining ? Math.ceil(rounded * 0.8 * 8) / 8 : 0,
    meters: Math.round(rounded * 0.9144 * 100) / 100 };
}

// ===== Core Logic: costing and pricing =====
export interface CostingInput {
  fabricYards: number; fabricPricePerYard: number; notionsCost: number;
  laborMinutes: number; laborRatePerHour: number; overheadPct: number;
  marginPct: number; rush?: boolean; depositPct?: number;
}
export function projectCosting(i: CostingInput) {
  const materials = i.fabricYards * i.fabricPricePerYard + i.notionsCost;
  const labor = (i.laborMinutes / 60) * i.laborRatePerHour;
  const subtotal = materials + labor;
  const overhead = subtotal * (i.overheadPct / 100);
  const rushFee = i.rush ? (subtotal + overhead) * 0.35 : 0;
  const price = (subtotal + overhead + rushFee) / (1 - i.marginPct / 100);
  const depositPct = i.depositPct ?? 50;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return { materials: r2(materials), labor: r2(labor), overhead: r2(overhead),
    rushFee: r2(rushFee), price: r2(price), deposit: r2(price * depositPct / 100),
    balance: r2(price * (1 - depositPct / 100)), profit: r2(price - subtotal - overhead - rushFee) };
}
export interface Plan { id: string; name: string; monthly: number; yearly: number;
  clients: number; projects: number; mannequin: boolean; teamSeats: number; }
export const PLANS: Plan[] = [
  { id: "free", name: "Atelier Free", monthly: 0, yearly: 0, clients: 10, projects: 5, mannequin: true, teamSeats: 1 },
  { id: "pro", name: "Atelier Pro", monthly: 14.99, yearly: 119.99, clients: -1, projects: -1, mannequin: true, teamSeats: 1 },
  { id: "studio", name: "Studio", monthly: 29.99, yearly: 239.99, clients: -1, projects: -1, mannequin: true, teamSeats: 5 },
  { id: "lifetime", name: "Lifetime", monthly: 249.99, yearly: 249.99, clients: -1, projects: -1, mannequin: true, teamSeats: 3 },
];
export const REGIONAL_TIERS = [
  { tier: "A", factor: 1, countries: ["US", "GB", "CA", "AU", "DE", "FR", "JP"] },
  { tier: "B", factor: 0.7, countries: ["ES", "IT", "PL", "KR", "MX", "BR"] },
  { tier: "C", factor: 0.45, countries: ["IN", "ID", "PH", "VN", "EG", "NG", "KE"] },
  { tier: "D", factor: 0.3, countries: ["PK", "BD", "ET", "GH", "NP"] },
];
export function regionalPrice(plan: Plan, cycle: "monthly" | "yearly", country: string) {
  const tier = REGIONAL_TIERS.find((t) => t.countries.includes(country.toUpperCase()))
    ?? REGIONAL_TIERS[0];
  const base = cycle === "monthly" ? plan.monthly : plan.yearly;
  return { price: Math.round(base * tier.factor * 100) / 100, tier: tier.tier, factor: tier.factor };
}
export function prorate(oldPrice: number, newPrice: number, daysUsed: number, cycleDays: number) {
  const remaining = Math.max(0, cycleDays - daysUsed);
  const credit = (oldPrice * remaining) / cycleDays;
  const charge = (newPrice * remaining) / cycleDays;
  return { credit: Math.round(credit * 100) / 100, charge: Math.round(charge * 100) / 100,
    dueToday: Math.round(Math.max(0, charge - credit) * 100) / 100 };
}
export function quotaCheck(plan: Plan, usedClients: number, usedProjects: number) {
  return {
    clientsOk: plan.clients < 0 || usedClients < plan.clients,
    projectsOk: plan.projects < 0 || usedProjects < plan.projects,
    clientsLeft: plan.clients < 0 ? Infinity : Math.max(0, plan.clients - usedClients),
    projectsLeft: plan.projects < 0 ? Infinity : Math.max(0, plan.projects - usedProjects),
  };
}

// ===== Core Logic: inventory =====
export function reorderPoint(dailyUse: number, leadDays: number, safetyDays = 3) {
  return Math.ceil(dailyUse * (leadDays + safetyDays));
}
export function economicOrderQty(annualDemand: number, orderCost: number, holdingCostPerUnit: number) {
  if (holdingCostPerUnit <= 0) return annualDemand;
  return Math.max(1, Math.round(Math.sqrt((2 * annualDemand * orderCost) / holdingCostPerUnit)));
}
export function inventoryValue(items: { qty: number; unitCost: number }[]) {
  return Math.round(items.reduce((s, i) => s + i.qty * i.unitCost, 0) * 100) / 100;
}

// ===== Core Logic: orders and appointments =====
export const ORDER_FLOW = ["consult", "measured", "cutting", "sewing", "fitting", "finishing", "ready", "delivered"] as const;
export type OrderStatus = typeof ORDER_FLOW[number];
export function nextOrderStatus(s: OrderStatus): OrderStatus {
  const i = ORDER_FLOW.indexOf(s);
  return ORDER_FLOW[Math.min(ORDER_FLOW.length - 1, i + 1)];
}
export function orderProgress(s: OrderStatus) {
  return Math.round(((ORDER_FLOW.indexOf(s) + 1) / ORDER_FLOW.length) * 100);
}
export interface Appointment { id: string; client: string; startMin: number; durationMin: number; kind: string; }
export function appointmentConflicts(list: Appointment[], candidate: Appointment) {
  return list.filter((a) => a.id !== candidate.id
    && candidate.startMin < a.startMin + a.durationMin
    && a.startMin < candidate.startMin + candidate.durationMin);
}
export function minutesToTime(min: number) {
  const h = Math.floor(min / 60), m = min % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

// ===== Core Logic: funny notifications and icon mood =====
export const NUDGES: Record<string, string[]> = {
  fittingTomorrow: [
    "{name}'s fitting is tomorrow. The mannequin is already dressed and judging your seam allowances.",
    "Tomorrow: {name}, one fitting, zero excuses. Press the garment, not your luck.",
  ],
  inactive: [
    "It would be a bummer to lose all that hard work, sew something today!",
    "Your sewing machine filed a missing-person report. It misses you.",
    "The fabric stash is whispering your name. Slightly creepy, mostly encouraging.",
  ],
  welcomeBack: [
    "{name}, is that really you? Welcome back my friend!",
    "The atelier kept your chair warm. The mannequin pretended not to notice.",
  ],
  deadline: [
    "{name}'s deadline is in {days} days. The bobbin is loaded; are you?",
    "Deadline approaching for {name}. Hem now, panic never.",
  ],
  milestone: [
    "Order delivered! Somewhere, a garment just made somebody's whole week.",
    "Another piece leaves the atelier looking expensive. As it should.",
  ],
};
export function pickNudge(kind: keyof typeof NUDGES, seed: number,
  vars: Record<string, string | number> = {}) {
  const list = NUDGES[kind];
  let text = list[Math.abs(seed) % list.length];
  Object.entries(vars).forEach(([k, v]) => { text = text.replaceAll(`{${k}}`, String(v)); });
  return text;
}
export type IconMood = "celebrating" | "proud" | "happy" | "content" | "worried" | "sad" | "angry" | "sleeping";
export function iconMood(daysInactive: number, ordersDeliveredToday = 0, deadlineTomorrow = false): IconMood {
  if (ordersDeliveredToday > 0) return "celebrating";
  if (daysInactive >= 30) return "sleeping";
  if (daysInactive >= 7) return "angry";
  if (daysInactive >= 4) return "sad";
  if (daysInactive >= 2) return "worried";
  if (deadlineTomorrow) return "proud";
  if (daysInactive === 0) return "happy";
  return "content";
}
export const MOOD_FACE: Record<IconMood, string> = {
  celebrating: "✦‿✦", proud: "•‿•", happy: "◕‿◕", content: "•‿•",
  worried: "•﹏•", sad: "•︵•", angry: "•̀_•́", sleeping: "– ‿ –",
};
export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
