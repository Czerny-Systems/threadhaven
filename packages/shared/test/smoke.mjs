
import { gradeMeasurements, recommendSize, SIZE_CHART } from "../dist/index.js";
const m = { bust: 38, waist: 30, hip: 41, height: 66, shoulder: 15.5,
  neck: 13.5, armLength: 24, inseam: 30, backLength: 16, thigh: 23 };
if (SIZE_CHART.length !== 16) throw new Error("chart");
if (gradeMeasurements(m, 2).bust !== 40) throw new Error("grade");
if (!["8","10","12"].includes(recommendSize(m))) throw new Error("size");
console.log("threadhaven-shared smoke ok");
