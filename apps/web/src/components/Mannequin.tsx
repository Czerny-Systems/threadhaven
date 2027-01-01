/** Purpose: the Threadhaven virtual mannequin — an SVG body that morphs
 * live with client measurements, with garment overlay and ease guides. */
import { mannequinGeometry, type Measurements, type GarmentType, type FitPreference } from "../lib/engine";

interface Props {
  measurements: Measurements; garment: GarmentType; fit: FitPreference;
  fabricColor: string; showGuides?: boolean;
}
export default function Mannequin({ measurements, garment, fit, fabricColor, showGuides = true }: Props) {
  const g = mannequinGeometry(measurements, garment, fit);
  const guide = (y: number, half: number, label: string, value: number) => (
    <g key={label}>
      <line x1={g.centerX - half - 26} x2={g.centerX + half + 26} y1={y} y2={y}
        stroke="#e8b4a0" strokeWidth="1" strokeDasharray="4 4" opacity="0.75" />
      <text x={g.centerX + half + 30} y={y + 4} fill="#f3d9cf" fontSize="11">
        {label} {value.toFixed(1)}″
      </text>
    </g>
  );
  return (
    <svg viewBox={g.viewBox} role="img" aria-label={`Virtual mannequin wearing a ${garment}`}
      style={{ width: "100%", maxWidth: 380, display: "block", margin: "0 auto" }}>
      <defs>
        <linearGradient id="fabricGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={fabricColor} />
          <stop offset="55%" stopColor={fabricColor} stopOpacity="0.82" />
          <stop offset="100%" stopColor="#e8b4a0" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8a5a72" />
          <stop offset="50%" stopColor="#c99bb0" />
          <stop offset="100%" stopColor="#8a5a72" />
        </linearGradient>
        <radialGradient id="stageGlow" cx="0.5" cy="0.42" r="0.55">
          <stop offset="0%" stopColor="#e8b4a0" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#e8b4a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={g.centerX} cy={300} rx={150} ry={250} fill="url(#stageGlow)" />
      <circle cx={g.centerX} cy={34} r={g.headR} fill="url(#bodyGrad)" />
      <path d={g.bodyPath} fill="url(#bodyGrad)" opacity="0.92" />
      <path d={g.garmentPath} fill="url(#fabricGrad)" stroke="#e8b4a0" strokeWidth="1.4"
        style={{ transition: "all .35s ease" }} />
      <line x1={g.centerX} x2={g.centerX} y1={g.waistY - 6} y2={g.hemY}
        stroke="#f3d9cf" strokeWidth="1" strokeDasharray="2 5" opacity="0.55" />
      {showGuides && guide(g.bustY, g.bustHalf, "Bust", measurements.bust)}
      {showGuides && guide(g.waistY, g.waistHalf, "Waist", measurements.waist)}
      {showGuides && guide(g.hipY, g.hipHalf, "Hip", measurements.hip)}
      <ellipse cx={g.centerX} cy={548} rx={86} ry={9} fill="#1d0a18" opacity="0.55" />
      <rect x={g.centerX - 3} y={500} width={6} height={44} rx={3} fill="#8a5a72" />
    </svg>
  );
}
