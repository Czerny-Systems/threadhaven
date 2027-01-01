/**
 * Purpose: scissors page-cut transition math — pure, tested.
 * Every navigation, the scissors travel a dashed stitch line and the
 * new page is revealed behind the cut. Reduced motion disables it.
 */

/** Total cut duration; brisk enough to never feel like waiting. */
export const CUT_DURATION_MS = 850;
/** Vertical position of the cut line, fraction of viewport height. */
export const CUT_LINE_Y = 0.42;
/** Snips per full traverse. */
export const SNIPS_PER_CUT = 7;
/** Maximum blade opening angle in degrees. */
export const MAX_BLADE_ANGLE = 26;

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Ease in-out cubic so the scissors start and land gently. */
export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Cut progress 0..1 at an elapsed time. */
export function cutProgress(elapsedMs: number, durationMs = CUT_DURATION_MS): number {
  if (durationMs <= 0) return 1;
  return easeInOutCubic(elapsedMs / durationMs);
}

/** Blade half-angle: opens and closes SNIPS_PER_CUT times per traverse. */
export function bladeAngle(progress: number): number {
  const p = clamp01(progress);
  // Ease the snipping amplitude in/out at the fabric edges.
  const envelope = Math.sin(Math.PI * Math.min(1, Math.max(0, p))) ** 0.35;
  return Math.abs(Math.sin(p * SNIPS_PER_CUT * Math.PI)) * MAX_BLADE_ANGLE * envelope;
}

/** Gentle bob perpendicular to travel, in pixels. */
export function scissorsBob(progress: number): number {
  return Math.sin(clamp01(progress) * SNIPS_PER_CUT * Math.PI * 2) * 3;
}

/** Whether the cut should play at all. */
export function shouldCut(reducedMotion: boolean): boolean {
  return !reducedMotion;
}

/** Fabric veil clip: uncut fabric remains ahead of the scissors. */
export function veilClipPath(progress: number): string {
  const pct = (clamp01(progress) * 100).toFixed(2);
  return `inset(0 0 0 ${pct}%)`;
}
