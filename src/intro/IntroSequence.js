/**
 * Cinematic full-screen intro - eyes open → energy arc → $SRF → site reveal.
 * Vanilla mount API (not React). Artwork is original brand SVG only.
 */

import gsap from "gsap";
import { createDevEye } from "./DevEye.js";
import { createQaEye } from "./QaEye.js";
import {
  FAILSAFE_MS,
  useIntroSequence,
} from "./useIntroSequence.js";

const ROOT_ID = "intro";

/**
 * Mount + run the intro when appropriate.
 * @returns {{ skip: () => void, dispose: () => void, active: boolean }}
 */
export function IntroSequence() {
  const api = useIntroSequence();
  const html = document.documentElement;

  let root = null;
  let timeline = null;
  let failsafeTimer = 0;
  let completed = false;
  let savedScrollY = 0;
  let savedOverflow = "";
  let savedHtmlOverflow = "";
  let unbindSkip = () => {};

  /** Reveal site under the overlay before the final fade (no blank frame). */
  const revealSite = () => {
    html.classList.add("intro-done");
    html.classList.remove("awaiting-intro");
  };

  /**
   * @param {{ unlockScroll?: boolean, entranceMode?: "full" | "compressed" | "none" }} [opts]
   */
  const finishPage = (opts = {}) => {
    revealSite();
    const mode = opts.entranceMode ?? "none";
    if (mode !== "none") {
      document.dispatchEvent(
        new CustomEvent("intro:entrance", {
          detail: { mode, scrollY: savedScrollY },
        })
      );
    }
    if (opts.unlockScroll !== false && mode === "none") {
      restoreScroll();
    }
    document.dispatchEvent(new CustomEvent("intro:done"));
  };

  const fireEntrance = (mode) => {
    document.dispatchEvent(
      new CustomEvent("intro:entrance", {
        detail: { mode, scrollY: savedScrollY },
      })
    );
  };

  const lockScroll = () => {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    savedOverflow = document.body.style.overflow;
    savedHtmlOverflow = html.style.overflow;
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
  };

  const restoreScroll = () => {
    document.body.style.overflow = savedOverflow;
    html.style.overflow = savedHtmlOverflow;
    window.scrollTo(0, savedScrollY);
  };

  const teardown = () => {
    clearTimeout(failsafeTimer);
    try {
      clearTimeout(window.__introFailsafe);
    } catch {
      /* absent */
    }
    unbindSkip();
    api.disposeTimeline(timeline);
    timeline = null;
    if (root?.parentNode) root.remove();
    root = null;
    const boot = document.getElementById("boot-screen");
    if (boot?.parentNode) boot.remove();
  };

  const complete = () => {
    if (completed) return;
    completed = true;
    api.markPlayed();
    teardown();
    /* Entrance already started mid-fade; keep scroll locked until entrance:done */
    revealSite();
    document.dispatchEvent(new CustomEvent("intro:done"));
  };

  const skip = () => {
    if (completed) return;
    completed = true;
    api.markPlayed();
    if (timeline) {
      timeline.kill();
      timeline = null;
    }
    if (root) {
      gsap.to(root, {
        opacity: 0,
        duration: 0.22,
        ease: "power2.inOut",
        onComplete: () => {
          teardown();
          finishPage({ unlockScroll: false, entranceMode: "compressed" });
        },
      });
    } else {
      teardown();
      finishPage({ unlockScroll: false, entranceMode: "compressed" });
    }
  };

  /* Gate: already seen, reduced motion, or shell said skip */
  if (
    !api.shouldPlay ||
    html.classList.contains("intro-skip") ||
    html.classList.contains("intro-done")
  ) {
    const existing = document.getElementById(ROOT_ID);
    if (existing) existing.remove();
    const boot = document.getElementById("boot-screen");
    if (boot && typeof window.__dismissBootScreen === "function") {
      window.__dismissBootScreen(false);
    } else if (boot) {
      boot.remove();
    }
    /* Returning / reduced-motion: no entrance choreography */
    finishPage({ unlockScroll: true, entranceMode: "none" });
    return { skip: () => {}, dispose: () => {}, active: false };
  }

  html.classList.add("awaiting-intro");
  lockScroll();

  root = buildDom();
  const mount = document.body || html;
  mount.appendChild(root);

  /* Crossfade: take over from static #boot-screen */
  if (typeof window.__dismissBootScreen === "function") {
    window.__dismissBootScreen(false);
  } else {
    document.getElementById("boot-screen")?.classList.add("boot-done");
  }

  const reducedDetail = (() => {
    try {
      return matchMedia("(max-width: 480px)").matches;
    } catch {
      return false;
    }
  })();

  const eyesRow = root.querySelector("[data-intro-eyes]");
  const leftSlot = root.querySelector("[data-intro-eye-left]");
  const rightSlot = root.querySelector("[data-intro-eye-right]");

  const devEye = createDevEye({ id: "intro-dev", reducedDetail });
  const qaEye = createQaEye({ id: "intro-qa", reducedDetail });
  leftSlot.appendChild(devEye);
  rightSlot.appendChild(qaEye);

  const pools = [...root.querySelectorAll("[data-intro-pool]")];
  const grounds = [...root.querySelectorAll("[data-intro-ground]")];
  const flares = [...root.querySelectorAll("[data-intro-flare]")];
  const slits = [...root.querySelectorAll("[data-intro-slit]")];
  const lids = [...root.querySelectorAll("[data-eye-lid]")];
  const irises = [...root.querySelectorAll("[data-eye-iris]")];
  const glowGroups = [...root.querySelectorAll("[data-eye-glow]")];
  const caret = root.querySelector("[data-eye-caret]");
  const check = root.querySelector("[data-eye-check]");
  const rings = [...devEye.querySelectorAll("[data-iris-ring]")];
  const brackets = devEye.querySelector("[data-iris-brackets]");
  const scans = [...qaEye.querySelectorAll("[data-iris-scan]")];
  const arc = root.querySelector("[data-intro-arc]");
  const arcSecondaries = [...root.querySelectorAll("[data-intro-arc-sec]")];
  const flash = root.querySelector("[data-intro-flash]");
  const logo = root.querySelector("[data-intro-logo]");
  const logoGlow = root.querySelector("[data-intro-logo-glow]");
  const logoPrompt = root.querySelector("[data-intro-logo-prompt]");
  const logoText = root.querySelector("[data-intro-logo-text]");
  const stage = root.querySelector("[data-intro-stage]");
  const progress = root.querySelector("[data-intro-progress]");
  const onGlowSpike = (eyeIndex) => {
    const group = glowGroups[eyeIndex];
    const pool = pools[eyeIndex];
    if (group) {
      gsap.fromTo(
        group,
        { opacity: 1.2 },
        { opacity: 1, duration: 0.28, ease: "power2.out" }
      );
    }
    if (pool) {
      gsap.fromTo(
        pool,
        { opacity: 0.62 },
        { opacity: 0.48, duration: 0.32, ease: "power2.out" }
      );
    }
  };

  timeline = api.createTimeline({
    root,
    eyes: eyesRow,
    pools,
    grounds,
    flares,
    slits,
    lids,
    irises,
    glowGroups,
    caret,
    check,
    rings,
    brackets,
    scans,
    arc,
    arcSecondaries,
    flash,
    logo,
    logoGlow,
    logoPrompt,
    logoText,
    stage,
    progress,
    onReveal: revealSite,
    onEntrance: ({ mode } = {}) => fireEntrance(mode || "full"),
    onComplete: complete,
    onGlowSpike,
  });

  unbindSkip = bindSkipHandlers(root, skip);

  /* Keep scroll locked through entrance; unlock when choreography finishes */
  document.addEventListener(
    "entrance:done",
    () => {
      restoreScroll();
    },
    { once: true }
  );

  failsafeTimer = setTimeout(() => {
    if (!completed) skip();
  }, FAILSAFE_MS);

  return {
    skip,
    dispose: () => {
      if (!completed) {
        completed = true;
        api.markPlayed();
        teardown();
        finishPage({ unlockScroll: true, entranceMode: "none" });
      }
    },
    active: true,
  };
}

function bindSkipHandlers(root, skip) {
  const btn = root.querySelector("[data-intro-skip]");
  const onKey = (e) => {
    /* Escape, or any key - skip immediately */
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    skip();
  };
  const onClick = (e) => {
    if (e.target.closest("[data-intro-skip]")) return;
    skip();
  };
  const onBtn = (e) => {
    e.preventDefault();
    e.stopPropagation();
    skip();
  };

  document.addEventListener("keydown", onKey);
  root.addEventListener("click", onClick);
  btn?.addEventListener("click", onBtn);

  return () => {
    document.removeEventListener("keydown", onKey);
    root.removeEventListener("click", onClick);
    btn?.removeEventListener("click", onBtn);
  };
}

function buildDom() {
  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.className = "intro-sequence";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Portfolio intro animation");

  root.innerHTML = `
    <div class="intro-sequence__stage" data-intro-stage>
      <div class="intro-sequence__atmosphere" aria-hidden="true">
        <div class="intro-sequence__vignette"></div>
      </div>

      <div class="intro-sequence__pair" data-intro-eyes aria-hidden="true">
        <div class="intro-sequence__orbit intro-sequence__orbit--left">
          <div class="intro-sequence__pool-anchor" aria-hidden="true">
            <div class="intro-sequence__pool" data-intro-pool>
              <div class="intro-sequence__pool-disk">
                <span class="intro-sequence__bloom"></span>
                <span class="intro-sequence__halo"></span>
                <span class="intro-sequence__core"></span>
              </div>
            </div>
            <span class="intro-sequence__ground" data-intro-ground></span>
          </div>
          <span class="intro-sequence__flare" data-intro-flare aria-hidden="true"></span>
          <span class="intro-sequence__slit" data-intro-slit></span>
          <div class="intro-sequence__eye-slot" data-intro-eye-left></div>
        </div>
        <div class="intro-sequence__orbit intro-sequence__orbit--right">
          <div class="intro-sequence__pool-anchor" aria-hidden="true">
            <div class="intro-sequence__pool" data-intro-pool>
              <div class="intro-sequence__pool-disk">
                <span class="intro-sequence__bloom"></span>
                <span class="intro-sequence__halo"></span>
                <span class="intro-sequence__core"></span>
              </div>
            </div>
            <span class="intro-sequence__ground" data-intro-ground></span>
          </div>
          <span class="intro-sequence__flare" data-intro-flare aria-hidden="true"></span>
          <span class="intro-sequence__slit" data-intro-slit></span>
          <div class="intro-sequence__eye-slot" data-intro-eye-right></div>
        </div>
      </div>

      <div class="intro-sequence__arc-wrap" aria-hidden="true">
        <span class="intro-sequence__arc-sec" data-intro-arc-sec style="--arc-y:-10px;--arc-delay:0"></span>
        <span class="intro-sequence__arc-sec" data-intro-arc-sec style="--arc-y:-4px;--arc-delay:1"></span>
        <span class="intro-sequence__arc" data-intro-arc></span>
        <span class="intro-sequence__arc-sec" data-intro-arc-sec style="--arc-y:5px;--arc-delay:2"></span>
        <span class="intro-sequence__arc-sec" data-intro-arc-sec style="--arc-y:11px;--arc-delay:3"></span>
      </div>

      <div class="intro-sequence__logo" data-intro-logo aria-hidden="true">
        <span class="intro-sequence__logo-glow" data-intro-logo-glow aria-hidden="true"></span>
        <span class="intro-sequence__logo-prompt" data-intro-logo-prompt>$</span>
        <span class="intro-sequence__logo-text" data-intro-logo-text>SRF</span>
      </div>
    </div>

    <div class="intro-sequence__flash" data-intro-flash aria-hidden="true"></div>

    <div class="intro-sequence__progress" aria-hidden="true">
      <span class="intro-sequence__progress-fill" data-intro-progress></span>
    </div>

    <button type="button" class="intro-sequence__skip glass glass--chip" data-intro-skip aria-label="Skip intro animation">
      Skip →
    </button>
  `;

  return root;
}

/* Named exports for reuse */
export { createDevEye as DevEye } from "./DevEye.js";
export { createQaEye as QaEye } from "./QaEye.js";
export { useIntroSequence } from "./useIntroSequence.js";
