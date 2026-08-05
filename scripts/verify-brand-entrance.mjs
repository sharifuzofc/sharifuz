/**
 * Frame-step verification for hero photo + name entrance.
 * Samples computed style every ~16.67ms (60fps) after intro:entrance.
 *
 * Usage: node scripts/verify-brand-entrance.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:5173/";
const FRAME_MS = 1000 / 60;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.addInitScript(() => {
  try {
    sessionStorage.clear();
    localStorage.clear();
  } catch {
    /* ignore */
  }
  window.__brandFrames = [];
  window.__brandMeta = { entranceAt: 0, done: false, preFlash: false };

  const sample = (label) => {
    const photo = document.querySelector("[data-hero-photo]");
    const lines = [...document.querySelectorAll(".hero-name .line")];
    const read = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      const tr = cs.transform;
      let x = 0;
      let scale = 1;
      if (tr && tr !== "none") {
        const m3 = tr.match(/matrix3d\(([^)]+)\)/);
        const m = tr.match(/matrix\(([^)]+)\)/);
        if (m3) {
          const p = m3[1].split(",").map(Number);
          scale = Math.hypot(p[0], p[1]);
          x = p[12];
        } else if (m) {
          const p = m[1].split(",").map(Number);
          scale = Math.hypot(p[0], p[1]);
          x = p[4];
        }
      }
      const blurM = (cs.filter || "").match(/blur\(([0-9.]+)px\)/);
      return {
        opacity: Number(cs.opacity),
        x,
        scale,
        blur: blurM ? Number(blurM[1]) : 0,
      };
    };
    return {
      t: performance.now(),
      label,
      photo: read(photo),
      line1: read(lines[0]),
      line2: read(lines[1]),
    };
  };

  /* Pre-flash probe: if visible at final pose before entrance event */
  const preCheck = () => {
    const s = sample("pre");
    const bad = (el, finalX = 0) =>
      el && el.opacity > 0.85 && Math.abs(el.x - finalX) < 2 && el.blur < 1;
    if (bad(s.photo) || bad(s.line1) || bad(s.line2)) {
      window.__brandMeta.preFlash = true;
    }
  };

  document.addEventListener(
    "intro:entrance",
    () => {
      window.__brandMeta.entranceAt = performance.now();
      preCheck();
      /* Fixed 60fps sampling (not rAF - headless can throttle) */
      const FRAME = 1000 / 60;
      let n = 0;
      const id = setInterval(() => {
        window.__brandFrames.push(sample("run"));
        n += 1;
        if (n >= 132 || window.__brandMeta.done) clearInterval(id);
      }, FRAME);
    },
    { once: true }
  );

  document.addEventListener(
    "entrance:done",
    () => {
      window.__brandMeta.done = true;
    },
    { once: true }
  );
});

await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });

/* Skip intro immediately → fires compressed entrance; brand timing stays 1400ms */
await page.waitForTimeout(400);
await page.keyboard.press("Escape");

await page.waitForFunction(() => window.__brandMeta?.done === true, null, {
  timeout: 20000,
});
/* Drain a few extra frames */
await page.waitForTimeout(100);

const { frames, meta } = await page.evaluate(() => ({
  frames: window.__brandFrames,
  meta: window.__brandMeta,
}));

await browser.close();

/** Mid-travel: partially transparent, blurred, and offset from rest */
function midTravel(el, startX) {
  if (!el) return false;
  const moving = Math.abs(el.x - 0) > 1.5 || (startX < 0 && el.x < -1.5);
  const translucent = el.opacity < 0.98;
  const blurred = el.blur > 0.25;
  return moving && translucent && blurred;
}

function countConsecutiveMid(key, startX) {
  let best = 0;
  let cur = 0;
  const spans = [];
  for (const f of frames) {
    const el = f[key];
    if (midTravel(el, startX)) {
      cur += 1;
      best = Math.max(best, cur);
    } else {
      if (cur > 0) spans.push(cur);
      cur = 0;
    }
  }
  if (cur > 0) spans.push(cur);
  return { best, spans, totalMid: spans.reduce((a, b) => a + b, 0) };
}

function blurResolvedBeforeStop(key, delaySec) {
  /*
   * Spec: blur reaches 0 at 80% of 1400ms; transform runs full 1400ms.
   * Pass if blur is ~0 by the 80% mark and stays resolved through the end
   * of the transform window (not still blurry when motion ends).
   */
  const fps = 60;
  const dur = 1.4;
  const startF = Math.round(delaySec * fps);
  const blurEndF = startF + Math.round(dur * 0.8 * fps);
  const moveEndF = startF + Math.round(dur * fps);

  const at = (i) => frames[Math.min(Math.max(i, 0), frames.length - 1)]?.[key];
  const blurAt80 = at(blurEndF);
  const blurAtEnd = at(moveEndF);

  let blurZeroAt = -1;
  for (let i = startF; i < frames.length; i++) {
    const el = frames[i][key];
    if (el && el.blur <= 0.35 && el.opacity > 0.05) {
      blurZeroAt = i;
      break;
    }
  }

  const ok =
    blurZeroAt >= 0 &&
    blurZeroAt <= blurEndF + 3 &&
    blurAt80 &&
    blurAt80.blur <= 0.35 &&
    blurAtEnd &&
    blurAtEnd.blur <= 0.35;

  return {
    ok,
    blurZeroAt,
    blurEndF,
    moveEndF,
    blurAt80: blurAt80?.blur,
    blurAtEnd: blurAtEnd?.blur,
  };
}

const photo = countConsecutiveMid("photo", -80);
const line1 = countConsecutiveMid("line1", -70);
const line2 = countConsecutiveMid("line2", -70);
const photoBlur = blurResolvedBeforeStop("photo", 0);
const l1Blur = blurResolvedBeforeStop("line1", 0.18);
const l2Blur = blurResolvedBeforeStop("line2", 0.32);

const c1 = photo.best >= 30;
const c2 = line1.best >= 30 && line2.best >= 30;
const c3 = !meta.preFlash;
const c4 = photoBlur.ok && l1Blur.ok && l2Blur.ok;

console.log("=== Brand entrance frame verification ===");
console.log(`frames sampled: ${frames.length}`);
console.log(`pre-flash detected: ${meta.preFlash}`);
console.log("");
console.log(
  `photo  consecutive mid-travel frames: ${photo.best} (total mid ${photo.totalMid})`
);
console.log(
  `line1  consecutive mid-travel frames: ${line1.best} (total mid ${line1.totalMid})`
);
console.log(
  `line2  consecutive mid-travel frames: ${line2.best} (total mid ${line2.totalMid})`
);
console.log("");
console.log("blur-before-stop:", { photo: photoBlur, line1: l1Blur, line2: l2Blur });
console.log("");
console.log("PASS CRITERIA:");
console.log(`  [ ${c1 ? "x" : " "} ] photo ≥ 30 consecutive mid-travel frames`);
console.log(`  [ ${c2 ? "x" : " "} ] each name line ≥ 30 consecutive mid-travel frames`);
console.log(`  [ ${c3 ? "x" : " "} ] no pre-flash`);
console.log(`  [ ${c4 ? "x" : " "} ] blur resolved before movement stops`);

if (!(c1 && c2 && c3 && c4)) {
  process.exitCode = 1;
  console.error("\nFAIL - criteria not met");
} else {
  console.log("\nPASS - all four criteria met");
}
