/** Purpose: Threadhaven engine tests — grading, ease, mannequin, costing, pricing, nudges, mood. */
import { describe, expect, it } from "vitest";
import {
  PLANS, appointmentConflicts, dartIntake, economicOrderQty, fabricYardage,
  fitWarnings, garmentMeasures, gradeMeasurements, gradedRun, iconMood,
  inchesToCm, inventoryValue, mannequinGeometry, minutesToTime, nextOrderStatus,
  orderProgress, pickNudge, projectCosting, prorate, quotaCheck, recommendSize,
  regionalPrice, reorderPoint, validateMeasurements, type Measurements,
} from "./engine";
import { DEFAULT_MEASUREMENTS } from "./data";

const m: Measurements = { ...DEFAULT_MEASUREMENTS };

describe("measurements and sizing", () => {
  it("converts units", () => { expect(inchesToCm(10)).toBeCloseTo(25.4); });
  it("recommends a size near the chart", () => {
    const r = recommendSize(m, "dress");
    expect(["8", "10", "12"]).toContain(r.size);
  });
  it("skirt sizing weights waist and hip", () => {
    expect(recommendSize({ ...m, bust: 60 }, "skirt").size)
      .toBe(recommendSize(m, "skirt").size);
  });
  it("flags implausible measurements", () => {
    expect(validateMeasurements({ ...m, waist: 90 }).length).toBeGreaterThan(0);
    expect(validateMeasurements(m)).toEqual([]);
  });
});

describe("grading", () => {
  it("grades bust/waist/hip by 1in per step", () => {
    const g = gradeMeasurements(m, 2);
    expect(g.bust).toBe(m.bust + 2); expect(g.waist).toBe(m.waist + 2);
    expect(g.hip).toBe(m.hip + 2);
  });
  it("grades shoulder by a quarter inch and height not at all", () => {
    const g = gradeMeasurements(m, 4);
    expect(g.shoulder).toBe(m.shoulder + 1); expect(g.height).toBe(m.height);
  });
  it("graded run covers the whole chart monotonically", () => {
    const run = gradedRun(m, "10");
    expect(run.length).toBe(16);
    for (let i = 1; i < run.length; i++)
      expect(run[i].measurements.bust).toBeGreaterThan(run[i - 1].measurements.bust);
  });
});

describe("ease and fit", () => {
  it("adds tailored ease for a gown", () => {
    const g = garmentMeasures(m, "gown", "tailored");
    expect(g.bust).toBe(m.bust + 2); expect(g.waist).toBe(m.waist + 1);
  });
  it("warns tight on close fit with no stretch", () => {
    const w = fitWarnings(m, "gown", "close", 0);
    expect(w.some((x) => x.level === "tight" || x.level === "snug")).toBe(true);
  });
  it("stretch fabric relieves tightness", () => {
    const plain = fitWarnings(m, "gown", "close", 0);
    const stretch = fitWarnings(m, "gown", "close", 8);
    expect(stretch.filter((x) => x.level === "ok").length)
      .toBeGreaterThanOrEqual(plain.filter((x) => x.level === "ok").length);
  });
  it("skirt fit skips the bust zone", () => {
    expect(fitWarnings(m, "skirt", "tailored").map((w) => w.zone)).not.toContain("bust");
  });
  it("dart intake grows with bust-waist difference", () => {
    expect(dartIntake({ ...m, waist: 24 }).frontDart)
      .toBeGreaterThan(dartIntake(m).frontDart);
  });
});

describe("virtual mannequin geometry", () => {
  it("morphs wider with larger measurements", () => {
    const small = mannequinGeometry({ ...m, bust: 32, waist: 25, hip: 35 }, "dress", "tailored");
    const large = mannequinGeometry({ ...m, bust: 50, waist: 42, hip: 54 }, "dress", "tailored");
    expect(large.bustHalf).toBeGreaterThan(small.bustHalf);
    expect(large.waistHalf).toBeGreaterThan(small.waistHalf);
    expect(large.hipHalf).toBeGreaterThan(small.hipHalf);
  });
  it("waist landmark sits between bust and hip", () => {
    const g = mannequinGeometry(m, "gown", "tailored");
    expect(g.waistY).toBeGreaterThan(g.bustY);
    expect(g.hipY).toBeGreaterThan(g.waistY);
  });
  it("gown hem falls below jacket hem", () => {
    expect(mannequinGeometry(m, "gown", "tailored").hemY)
      .toBeGreaterThan(mannequinGeometry(m, "jacket", "tailored").hemY);
  });
  it("produces closed paths", () => {
    const g = mannequinGeometry(m, "dress", "relaxed");
    expect(g.bodyPath.endsWith("Z")).toBe(true);
    expect(g.garmentPath.endsWith("Z")).toBe(true);
  });
});

describe("fabric yardage", () => {
  it("wider fabric needs fewer yards", () => {
    const narrow = fabricYardage({ garment: "gown", measurements: m, fabricWidthIn: 45 });
    const wide = fabricYardage({ garment: "gown", measurements: m, fabricWidthIn: 60 });
    expect(wide.buyYards).toBeLessThan(narrow.buyYards);
  });
  it("nap and shrinkage increase yardage", () => {
    const base = fabricYardage({ garment: "dress", measurements: m, fabricWidthIn: 45 });
    const extra = fabricYardage({ garment: "dress", measurements: m, fabricWidthIn: 45,
      nap: true, shrinkagePct: 5, patternRepeatIn: 6 });
    expect(extra.yards).toBeGreaterThan(base.yards);
  });
  it("rounds purchases up to the eighth yard", () => {
    const y = fabricYardage({ garment: "skirt", measurements: m, fabricWidthIn: 45 });
    expect(Math.round(y.buyYards * 8)).toBe(y.buyYards * 8);
  });
});

describe("costing and pricing", () => {
  const costing = projectCosting({ fabricYards: 5, fabricPricePerYard: 28, notionsCost: 38,
    laborMinutes: 720, laborRatePerHour: 45, overheadPct: 15, marginPct: 25 });
  it("splits deposit and balance to the price", () => {
    expect(costing.deposit + costing.balance).toBeCloseTo(costing.price, 1);
  });
  it("rush raises the price", () => {
    const rush = projectCosting({ fabricYards: 5, fabricPricePerYard: 28, notionsCost: 38,
      laborMinutes: 720, laborRatePerHour: 45, overheadPct: 15, marginPct: 25, rush: true });
    expect(rush.price).toBeGreaterThan(costing.price);
    expect(rush.rushFee).toBeGreaterThan(0);
  });
  it("regional pricing discounts lower tiers", () => {
    const pro = PLANS.find((p) => p.id === "pro")!;
    expect(regionalPrice(pro, "yearly", "IN").price)
      .toBeLessThan(regionalPrice(pro, "yearly", "US").price);
  });
  it("proration credits unused time", () => {
    const p = prorate(100, 200, 15, 30);
    expect(p.credit).toBe(50); expect(p.dueToday).toBe(50);
  });
  it("free plan quotas bind, pro does not", () => {
    expect(quotaCheck(PLANS[0], 10, 0).clientsOk).toBe(false);
    expect(quotaCheck(PLANS[1], 500, 500).clientsOk).toBe(true);
  });
});

describe("inventory, orders, appointments", () => {
  it("reorder point covers lead plus safety", () => {
    expect(reorderPoint(0.8, 7)).toBe(8);
  });
  it("EOQ is positive and sane", () => {
    const q = economicOrderQty(120, 18, 4);
    expect(q).toBeGreaterThan(10); expect(q).toBeLessThan(120);
  });
  it("inventory value sums stock", () => {
    expect(inventoryValue([{ qty: 2, unitCost: 10 }, { qty: 3, unitCost: 5 }])).toBe(35);
  });
  it("order flow advances and caps at delivered", () => {
    expect(nextOrderStatus("sewing")).toBe("fitting");
    expect(nextOrderStatus("delivered")).toBe("delivered");
    expect(orderProgress("delivered")).toBe(100);
  });
  it("detects appointment conflicts", () => {
    const list = [{ id: "a", client: "A", startMin: 600, durationMin: 45, kind: "Fitting" }];
    expect(appointmentConflicts(list,
      { id: "b", client: "B", startMin: 630, durationMin: 30, kind: "Fitting" }).length).toBe(1);
    expect(appointmentConflicts(list,
      { id: "b", client: "B", startMin: 645, durationMin: 30, kind: "Fitting" }).length).toBe(0);
  });
  it("formats times", () => { expect(minutesToTime(600)).toBe("10:00 AM"); expect(minutesToTime(840)).toBe("2:00 PM"); });
});

describe("nudges and icon mood", () => {
  it("personalizes the welcome-back nudge", () => {
    expect(pickNudge("welcomeBack", 0, { name: "Jerathel" }))
      .toContain("Jerathel, is that really you? Welcome back my friend!");
  });
  it("inactive nudge carries the bummer line", () => {
    expect(pickNudge("inactive", 0)).toContain("bummer to lose all that hard work");
  });
  it("mood spectrum follows inactivity", () => {
    expect(iconMood(0)).toBe("happy");
    expect(iconMood(3)).toBe("worried");
    expect(iconMood(5)).toBe("sad");
    expect(iconMood(10)).toBe("angry");
    expect(iconMood(45)).toBe("sleeping");
    expect(iconMood(10, 1)).toBe("celebrating");
  });
});
