import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:5173/";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.addInitScript(() => {
  try {
    sessionStorage.setItem("introPlayed", "true");
    sessionStorage.setItem("introSeen", "1");
  } catch {
    /* ignore */
  }
});

await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1000);
const before = await page.evaluate(() => {
  const work = document.getElementById("work");
  if (!work) return 0;
  const y =
    work.getBoundingClientRect().top +
    window.scrollY -
    window.innerHeight * 0.25;
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo({ top: Math.max(0, y), left: 0, behavior: "instant" });
  return Math.round(window.scrollY);
});
await page.waitForTimeout(100);

await page.evaluate(() => {
  const card =
    document.querySelector("a.proj-card[data-project-slug]") ||
    document.querySelector("a.proj-card");
  card?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
});
await page.waitForSelector("[data-pm-root].is-open", { timeout: 8000 });
await page.waitForTimeout(300);
const mid = await page.evaluate(() => Math.round(window.scrollY));

await page.keyboard.press("Escape");
await page.waitForFunction(() => !document.querySelector("[data-pm-root]"), null, {
  timeout: 5000,
});
await page.waitForTimeout(400);
const afterEsc = await page.evaluate(() => Math.round(window.scrollY));

await page.evaluate(() => {
  const card = document.querySelector("a.proj-card");
  card?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
});
await page.waitForSelector("[data-pm-root].is-open");
/* scrollY is 0 while body is position:fixed — compare restores to `before` */
await page.evaluate(() => window.__projectModal?.close());
await page.waitForFunction(() => !document.querySelector("[data-pm-root]"));
await page.waitForTimeout(400);
const afterApi = await page.evaluate(() => Math.round(window.scrollY));

/* next through projects then close */
const anchor = await page.evaluate(() => Math.round(window.scrollY));
await page.evaluate(() => {
  const card = document.querySelector("a.proj-card");
  card?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
});
await page.waitForSelector("[data-pm-root].is-open");
await page.evaluate(() => {
  window.__projectModal?.next();
  window.__projectModal?.next();
  window.__projectModal?.next();
});
await page.waitForTimeout(400);
await page.evaluate(() => window.__projectModal?.close());
await page.waitForFunction(() => !document.querySelector("[data-pm-root]"));
await page.waitForTimeout(400);
const afterNav = await page.evaluate(() => Math.round(window.scrollY));

/* backdrop close */
await page.evaluate(() => {
  const card = document.querySelector("a.proj-card");
  card?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
});
await page.waitForSelector("[data-pm-root].is-open");
await page.evaluate(() => {
  const bd = document.querySelector("[data-pm-backdrop]");
  if (!bd) return;
  bd.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  bd.dispatchEvent(new MouseEvent("click", { bubbles: true }));
});
await page.waitForFunction(() => !document.querySelector("[data-pm-root]"));
await page.waitForTimeout(400);
const afterBackdrop = await page.evaluate(() => Math.round(window.scrollY));

/* direct URL */
await page.goto(new URL("?project=metaspark", BASE).href, {
  waitUntil: "networkidle",
});
await page.waitForSelector("[data-pm-root].is-open", { timeout: 10000 });
await page.evaluate(() => window.__projectModal?.close());
await page.waitForFunction(() => !document.querySelector("[data-pm-root]"));
await page.waitForTimeout(500);
const direct = await page.evaluate(() => ({
  href: location.href,
  y: Math.round(window.scrollY),
  workOffset: Math.round(
    document.getElementById("work")?.getBoundingClientRect().top ?? 999
  ),
  hasProjectParam: new URL(location.href).searchParams.has("project"),
}));

/* close button inside panel? */
await page.evaluate(() => {
  const card = document.querySelector("a.proj-card");
  card?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
});
await page.waitForSelector("[data-pm-root].is-open");
const closeInside = await page.evaluate(() => {
  const close = document.querySelector("[data-pm-close]");
  const panel = document.querySelector("[data-pm-panel]");
  return !!(close && panel && panel.contains(close));
});

await browser.close();

const report = {
  before,
  mid,
  afterEsc,
  afterApi,
  afterNav,
  afterBackdrop,
  anchor,
  escDelta: Math.abs(afterEsc - before),
  apiDelta: Math.abs(afterApi - before),
  navDelta: Math.abs(afterNav - anchor),
  backdropDelta: Math.abs(afterBackdrop - before),
  direct,
  closeInside,
};
console.log(JSON.stringify(report, null, 2));

const pass =
  report.escDelta <= 2 &&
  report.apiDelta <= 2 &&
  report.navDelta <= 2 &&
  report.backdropDelta <= 2 &&
  !report.direct.hasProjectParam &&
  Math.abs(report.direct.workOffset) < 120 &&
  report.closeInside;

console.log(pass ? "\nPASS" : "\nFAIL");
process.exitCode = pass ? 0 : 1;
