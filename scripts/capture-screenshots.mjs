#!/usr/bin/env node
/** Purpose: capture every Threadhaven screen desktop + phone via ?view=. */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "screenshots");
const BASE = process.env.BASE_URL ?? "http://localhost:5173";
const VIEWS = ["home","mannequin","clients","patterns","inventory","orders","appointments","pricing","notifications","settings"];
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? "playwright");
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
let n = 0;
for (const factor of [
  { name: "desktop", viewport: { width: 1440, height: 1000 }, isMobile: false },
  { name: "phone", viewport: { width: 390, height: 844 }, isMobile: true },
]) {
  const ctx = await browser.newContext({ viewport: factor.viewport, isMobile: factor.isMobile, colorScheme: "dark" });
  const page = await ctx.newPage();
  for (const view of VIEWS) {
    await page.goto(`${BASE}/?view=${view}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200); // let the scissors cut finish
    const png = await page.screenshot({ type: "png" });
    await writeFile(join(OUT, `${view}-${factor.name}.png`), png);
    const b64 = png.toString("base64");
    const w = factor.viewport.width, h = factor.viewport.height;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="data:image/png;base64,${b64}"/></svg>`;
    await writeFile(join(OUT, `${view}-${factor.name}.svg`), svg);
    n++;
  }
  await ctx.close();
}
await browser.close();
console.log(`captured ${n} screenshots`);
