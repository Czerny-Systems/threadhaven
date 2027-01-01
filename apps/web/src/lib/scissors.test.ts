/**
 * Purpose: regression tests for the scissors page-cut transition math.
 */
import { describe, expect, it } from "vitest";
import {
  CUT_DURATION_MS, MAX_BLADE_ANGLE, bladeAngle, clamp01, cutProgress,
  easeInOutCubic, scissorsBob, shouldCut, veilClipPath,
} from "./scissors";

describe("scissors cut", () => {
  it("clamps and eases monotonically", () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    let prev = -1;
    for (let t = 0; t <= 1.001; t += 0.05) {
      const e = easeInOutCubic(t);
      expect(e).toBeGreaterThanOrEqual(prev);
      prev = e;
    }
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
  });

  it("progress spans the duration and then completes", () => {
    expect(cutProgress(0)).toBe(0);
    expect(cutProgress(CUT_DURATION_MS)).toBe(1);
    expect(cutProgress(CUT_DURATION_MS * 3)).toBe(1);
    expect(cutProgress(CUT_DURATION_MS / 2)).toBeCloseTo(0.5, 5);
  });

  it("blades snip within bounds and close at both edges", () => {
    expect(bladeAngle(0)).toBe(0);
    expect(bladeAngle(1)).toBeCloseTo(0, 5);
    let max = 0;
    for (let p = 0; p <= 1; p += 0.01) {
      const a = bladeAngle(p);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(MAX_BLADE_ANGLE);
      max = Math.max(max, a);
    }
    expect(max).toBeGreaterThan(MAX_BLADE_ANGLE * 0.8);
  });

  it("bob stays subtle and veil reveals left to right", () => {
    for (let p = 0; p <= 1; p += 0.05) expect(Math.abs(scissorsBob(p))).toBeLessThanOrEqual(3);
    expect(veilClipPath(0)).toBe("inset(0 0 0 0.00%)");
    expect(veilClipPath(0.5)).toBe("inset(0 0 0 50.00%)");
    expect(veilClipPath(1)).toBe("inset(0 0 0 100.00%)");
    expect(veilClipPath(2)).toBe("inset(0 0 0 100.00%)");
  });

  it("respects reduced motion", () => {
    expect(shouldCut(false)).toBe(true);
    expect(shouldCut(true)).toBe(false);
  });
});
