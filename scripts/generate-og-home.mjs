/**
 * Renders assets/images/og-home.png (1200×630) for Open Graph / Twitter.
 * Run: node scripts/generate-og-home.mjs
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, "../public/assets/images");
const OUT = resolve(OUT_DIR, "og-home.png");
const OUT_JPG = resolve(OUT_DIR, "og-home.jpg");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  @import url("https://api.fontshare.com/v2/css?f[]=clash-display@700&f[]=satoshi@500,700&display=swap");
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px;
    font-family: "Satoshi", system-ui, sans-serif;
    color: #e8eefb;
    background:
      radial-gradient(ellipse 70% 60% at 20% 30%, rgba(34,211,238,0.18), transparent 55%),
      radial-gradient(ellipse 50% 50% at 85% 70%, rgba(167,139,250,0.16), transparent 50%),
      linear-gradient(160deg, #071525 0%, #0a1628 45%, #050a14 100%);
    display: flex; align-items: center; justify-content: center;
    position: relative; overflow: hidden;
  }
  body::before {
    content: "";
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px),
      linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse 80% 70% at 50% 50%, #000 20%, transparent 75%);
  }
  .card {
    position: relative; z-index: 1;
    width: 1080px; padding: 56px 64px;
    border-radius: 28px;
    background: rgba(255,255,255,0.04);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.14),
      inset 0 0 0 1px rgba(255,255,255,0.08),
      0 24px 64px rgba(0,0,0,0.35);
  }
  .eyebrow {
    font-family: "JetBrains Mono", ui-monospace, monospace;
    font-size: 18px; letter-spacing: 0.14em; text-transform: uppercase;
    color: #67e8f9; margin-bottom: 18px;
  }
  h1 {
    font-family: "Clash Display", "Satoshi", sans-serif;
    font-size: 72px; font-weight: 700; line-height: 0.95;
    letter-spacing: -0.02em; margin-bottom: 22px;
  }
  .roles {
    font-size: 28px; font-weight: 500; color: rgba(232,238,251,0.88);
    margin-bottom: 28px; max-width: 900px;
  }
  .meta {
    display: flex; gap: 16px; flex-wrap: wrap; align-items: center;
  }
  .pill {
    font-size: 20px; font-weight: 700;
    padding: 10px 18px; border-radius: 999px;
    background: rgba(34,211,238,0.14);
    border: 1px solid rgba(34,211,238,0.35);
    color: #a5f3fc;
  }
  .pill.dim {
    background: rgba(255,255,255,0.06);
    border-color: rgba(255,255,255,0.12);
    color: rgba(232,238,251,0.75);
    font-weight: 500;
  }
</style>
</head>
<body>
  <div class="card">
    <p class="eyebrow">Portfolio · AZAdemy Studio</p>
    <h1>Sharifuz Zaman</h1>
    <p class="roles">Freelance Web Developer &amp; SQA Engineer · Design &amp; Video</p>
    <div class="meta">
      <span class="pill">Dhaka - Worldwide</span>
      <span class="pill dim">sharifuzofc.github.io</span>
    </div>
  </div>
</body>
</html>`;

mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await page.setContent(html, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: OUT, type: "png", omitBackground: false });
await browser.close();
try {
  const sharp = (await import("sharp")).default;
  await sharp(OUT).jpeg({ quality: 85, mozjpeg: true }).toFile(OUT_JPG);
  console.log("wrote", OUT_JPG);
} catch {
  console.warn("sharp not available — PNG only; convert og-home.png → .jpg before deploy");
}
console.log("wrote", OUT);
