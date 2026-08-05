/**
 * Verify entrance first-frame offsets + mid-travel frames.
 * Usage: node scripts/verify-entrance-travel.mjs [baseUrl]
 */
import { chromium } from "playwright";

const base = process.argv[2] || "http://127.0.0.1:5175/";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.addInitScript(() => {
  try {
    sessionStorage.clear();
  } catch {
    /* ignore */
  }
});

await page.goto(base, { waitUntil: "networkidle", timeout: 60000 });

await page.waitForFunction(() => !!window.__homeEntrance, { timeout: 20000 });

const result = await page.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const html = document.documentElement;
  const api = window.__homeEntrance;

  html.classList.remove("intro-skip", "entrance-done");
  html.classList.add("js-ready", "entrance-pending", "intro-done");
  document.getElementById("intro")?.remove();

  api.arm();
  api.play({ mode: "full", scrollY: 0 });

  let tl = null;
  for (let i = 0; i < 50; i++) {
    tl = window.__entranceTl;
    if (tl) break;
    await wait(20);
  }
  if (!tl) return { error: "no timeline" };

  tl.pause(0);
  tl.progress(0);
  await wait(30);

  const probe = () => {
    const photo = document.querySelector("[data-hero-photo]");
    const line = document.querySelector(".hero-name .line");
    const nav = document.querySelector("[data-nav]");
    const tabs = document.querySelector(".hero-switcher-track");
    const tagline = document.querySelector(".hero-tagline");
    const cta = document.querySelector(".hero-cta .btn-primary");
    const card = document.querySelector(".hero-stats .stat-tile");
    const bubble = document.querySelector(".hero-brand .bubble-strip");
    const canvas = document.getElementById("hero-canvas");
    const hire = document.querySelector(".nav > .nav-hire");
    const m = (el) => {
      if (!el) return null;
      const t = getComputedStyle(el).transform;
      if (!t || t === "none") return { x: 0, y: 0 };
      const n = new DOMMatrixReadOnly(t);
      return { x: Math.round(n.m41), y: Math.round(n.m42) };
    };
    return {
      photo: m(photo),
      line: m(line),
      nav: m(nav),
      tabs: m(tabs),
      tagline: m(tagline),
      cta: m(cta),
      card: m(card),
      bubble: m(bubble),
      canvas: m(canvas),
      hireVisible: !!(
        hire &&
        hire.getBoundingClientRect().width > 0 &&
        getComputedStyle(hire).display !== "none" &&
        getComputedStyle(hire).visibility !== "hidden" &&
        Number(getComputedStyle(hire).opacity) > 0.5
      ),
    };
  };

  const frame0 = probe();

  const samples = [];
  let consecutive = 0;
  let maxConsecutive = 0;
  for (let i = 0; i < 55; i++) {
    tl.time(i / 60);
    const p = probe();
    const traveling =
      Math.abs(p.photo?.x || 0) > 4 ||
      Math.abs(p.line?.x || 0) > 4 ||
      Math.abs(p.nav?.y || 0) > 4 ||
      Math.abs(p.tabs?.y || 0) > 4 ||
      Math.abs(p.cta?.y || 0) > 4 ||
      Math.abs(p.card?.y || 0) > 4;
    if (traveling) {
      consecutive += 1;
      maxConsecutive = Math.max(maxConsecutive, consecutive);
    } else {
      consecutive = 0;
    }
    samples.push({
      i,
      traveling,
      photoX: p.photo?.x,
      navY: p.nav?.y,
      tabsY: p.tabs?.y,
    });
  }

  return {
    frame0,
    maxConsecutiveTravelFrames: maxConsecutive,
    sampleHead: samples.slice(0, 6),
    sampleAt40: samples[39],
  };
});

await page.screenshot({
  path: "assets/audit/entrance-frame0-check.png",
  fullPage: false,
});

console.log(JSON.stringify(result, null, 2));
await browser.close();

if (result.error) {
  console.error("VERIFY FAILED:", result.error);
  process.exit(1);
}

const f0 = result.frame0;
const checks = {
  photoLeft: f0.photo && f0.photo.x <= -70,
  nameLeft: f0.line && f0.line.x <= -60,
  navAbove: f0.nav && f0.nav.y <= -40,
  tabsBelow: f0.tabs && f0.tabs.y >= 50,
  tagBelow: f0.tagline && f0.tagline.y >= 40,
  ctaBelow: f0.cta && f0.cta.y >= 45,
  cardBelow: f0.card && f0.card.y >= 55,
  shapesOut:
    (f0.bubble && f0.bubble.x <= -80) || (f0.canvas && f0.canvas.x >= 80),
  hireOk: f0.hireVisible === true,
  travel40: result.maxConsecutiveTravelFrames >= 40,
};

console.log("CHECKS", checks);
const ok = Object.values(checks).every(Boolean);
if (!ok) {
  console.error("VERIFY FAILED");
  process.exit(1);
}
console.log(
  "VERIFY OK - consecutive mid-travel frames:",
  result.maxConsecutiveTravelFrames
);
