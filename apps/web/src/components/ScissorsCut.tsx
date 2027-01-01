/**
 * Purpose: the Threadhaven scissors page-cut. On every page load and
 * every navigation, rose-gold scissors travel a dashed stitch line
 * across the viewport, snipping as they go, and the new page is
 * revealed behind the cut as the plum fabric veil parts. Consistent
 * on every page; disabled entirely under prefers-reduced-motion.
 * Also leaves a faint stitched thread trail behind the cursor.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CUT_DURATION_MS, CUT_LINE_Y, bladeAngle, cutProgress, scissorsBob,
  shouldCut, veilClipPath,
} from "../lib/scissors";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== "undefined"
      && matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Hand-drawn rose-gold scissors; blades rotate around the pivot screw. */
function Scissors({ angle }: { angle: number }) {
  const blade = "M-4 -3 L62 -10 L74 0 L62 8 L-4 4 Z";
  return (
    <svg className="cut-scissors-svg" viewBox="-58 -40 140 80" width="176" height="100"
      aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="th-blade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c97b63" />
          <stop offset="0.55" stopColor="#f3d9cf" />
          <stop offset="1" stopColor="#e8b4a0" />
        </linearGradient>
      </defs>
      {/* lower blade + handle */}
      <g transform={`rotate(${angle})`}>
        <path d={blade} fill="url(#th-blade)" stroke="#8a4a38" strokeWidth="1.4" />
        <path d="M0 0 L-32 16" stroke="#c97b63" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="-43" cy="22" rx="15" ry="10.5" fill="none"
          stroke="#e8b4a0" strokeWidth="7" transform="rotate(24 -43 22)" />
      </g>
      {/* upper blade + handle */}
      <g transform={`rotate(${-angle})`}>
        <path d={blade} fill="url(#th-blade)" stroke="#8a4a38" strokeWidth="1.4" />
        <path d="M0 0 L-32 -16" stroke="#c97b63" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="-43" cy="-22" rx="15" ry="10.5" fill="none"
          stroke="#e8b4a0" strokeWidth="7" transform="rotate(-24 -43 -22)" />
      </g>
      {/* pivot screw */}
      <circle cx="0" cy="0" r="5" fill="#7b2d5b" stroke="#f3d9cf" strokeWidth="2" />
      <circle cx="0" cy="0" r="1.6" fill="#f3d9cf" />
    </svg>
  );
}

interface TrailDot { id: number; x: number; y: number }

export default function ScissorsCut({ cutKey }: { cutKey: string }) {
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState(0);
  // Start covered so the first paint is fabric, never a flash of page.
  const [active, setActive] = useState(
    () => typeof matchMedia === "undefined"
      || !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [trail, setTrail] = useState<TrailDot[]>([]);
  const rafRef = useRef(0);
  const lastDot = useRef({ x: -99, y: -99 });
  const dotId = useRef(0);

  // Play on mount and on every navigation (cutKey changes per page).
  // Layout effect: veil covers before paint, so no flash of new page.
  useLayoutEffect(() => {
    if (!shouldCut(reduced)) { setActive(false); setProgress(1); return; }
    setProgress(0);
    setActive(true);
    const start = performance.now();
    const tick = (now: number) => {
      const p = cutProgress(now - start, CUT_DURATION_MS);
      setProgress(p);
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
      else setActive(false);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [cutKey, reduced]);

  // Faint stitched thread trail behind a fine pointer; classy, sparse.
  useEffect(() => {
    if (reduced || typeof matchMedia === "undefined"
      || !matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - lastDot.current.x;
      const dy = e.clientY - lastDot.current.y;
      if (dx * dx + dy * dy < 28 * 28) return;
      lastDot.current = { x: e.clientX, y: e.clientY };
      const id = ++dotId.current;
      setTrail((dots) => [...dots.slice(-14), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => setTrail((dots) => dots.filter((d) => d.id !== id)), 650);
    };
    addEventListener("pointermove", onMove, { passive: true });
    return () => removeEventListener("pointermove", onMove);
  }, [reduced]);

  const pct = progress * 100;
  return (
    <>
      {trail.map((d) => (
        <span key={d.id} className="thread-trail-dot" aria-hidden="true"
          style={{ left: d.x, top: d.y }} />
      ))}
      {active && (
        <div className="cut-overlay" aria-hidden="true" data-testid="scissors-cut">
          {/* uncut plum fabric ahead of the scissors */}
          <div className="cut-veil" style={{ clipPath: veilClipPath(progress) }}>
          </div>
          {/* dashed stitch line still to cut */}
          <div className="cut-line" style={{ top: `${CUT_LINE_Y * 100}%` }} />
          {/* bright cut edge already travelled */}
          <div className="cut-edge"
            style={{ top: `${CUT_LINE_Y * 100}%`, width: `${pct}%` }} />
          <div className="cut-scissors"
            style={{
              left: `${pct}%`,
              top: `${CUT_LINE_Y * 100}%`,
              transform: `translate(-68%, calc(-50% + ${scissorsBob(progress)}px))`,
            }}>
            <Scissors angle={bladeAngle(progress)} />
          </div>
        </div>
      )}
    </>
  );
}
