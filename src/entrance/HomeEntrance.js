/**
 * Choreographed home-page entrance - every element visibly TRAVELS.
 *
 * Bug that this fixes: glide() used GSAP .to() for transforms while opacity/filter
 * used .fromTo(). The transform tween effectively started at the resting pose, so
 * elements only blurred/faded in place (cause b). All motion is now explicit fromTo.
 */

import gsap from "gsap";

const EASE = cssCubicBezier(0.22, 1, 0.36, 1);
const ENTRANCE_FLAG = "entrancePlayed";
const EL_DUR = 1.5;
const GROUP_GAP = 0.12;
const BTN_GAP = 0.08;
const CARD_GAP = 0.095;
const NAME_LINE_GAP = 0.09;

/**
 * @returns {{
 *   arm: () => void,
 *   play: (opts?: { mode?: "full" | "compressed", scrollY?: number }) => void,
 *   settle: () => void,
 *   shouldSkip: boolean,
 * }}
 */
export function useHomeEntrance() {
  const reducedMotion = (() => {
    try {
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  })();

  const returningSession = (() => {
    try {
      return !!(
        sessionStorage.getItem("introPlayed") ||
        sessionStorage.getItem("introSeen")
      );
    } catch {
      return true;
    }
  })();

  const shouldSkip = returningSession || reducedMotion;

  let timeline = null;
  let armed = false;
  let played = false;
  /** @type {HTMLElement[]} */
  let willChangeNodes = [];

  const arm = () => {
    if (shouldSkip || armed) return;
    armed = true;
    const html = document.documentElement;
    html.classList.add("js-ready", "entrance-pending");
    html.classList.remove("entrance-done");
    tagEntranceItems();
    ensureGridLayer();
  };

  const settle = () => {
    played = true;
    const html = document.documentElement;
    html.classList.add("js-ready", "entrance-done", "intro-done");
    html.classList.remove("entrance-pending", "awaiting-intro");
    try {
      window.__hero3dEntrance?.settle();
    } catch {
      /* scene not ready */
    }
    removeGridLayer();
    markSettledTiles();
    clearWillChange();
    unlockScroll();
    try {
      sessionStorage.setItem(ENTRANCE_FLAG, "1");
    } catch {
      /* private mode */
    }
    document.dispatchEvent(new CustomEvent("entrance:done"));
  };

  /**
   * @param {{ mode?: "full" | "compressed", scrollY?: number }} [opts]
   */
  const play = (opts = {}) => {
    /* Exactly once per page load — modal close must never re-fire entrance */
    if (played) return;
    if (shouldSkip || reducedMotion) {
      settle();
      return;
    }

    if (!armed) arm();
    played = true;
    tagEntranceItems();

    const mode = opts.mode === "compressed" ? "compressed" : "full";
    const durScale = mode === "compressed" ? 0.55 : 1;
    const dur = EL_DUR * durScale;
    const groupGap = mode === "compressed" ? 0.05 : GROUP_GAP;
    const btnGap = mode === "compressed" ? 0.04 : BTN_GAP;
    const cardGap = mode === "compressed" ? 0.05 : CARD_GAP;

    const nav = document.querySelector("[data-nav]");
    const hire = document.querySelector(".nav > .nav-hire");
    const photo = document.querySelector("[data-hero-photo]");
    const nameLines = [...document.querySelectorAll(".hero-name .line")];
    const tabs = document.querySelector(".hero-switcher-track");
    const tagline = document.querySelector(".hero-tagline");
    const ctas = [
      ...document.querySelectorAll(
        ".hero-cta .btn-primary, .hero-cta .btn-secondary"
      ),
    ];
    const stats = [...document.querySelectorAll(".hero-stats .stat-tile")];
    const scrollCue = document.querySelector(".hero .scroll-pill");
    const bubble = document.querySelector(".hero-brand .bubble-strip");
    const canvas = document.getElementById("hero-canvas");
    const glow = document.querySelector(".hero-glow");
    const grid = ensureGridLayer();

    const nodes = [
      nav,
      hire,
      photo,
      ...nameLines,
      tabs,
      tagline,
      ...ctas,
      ...stats,
      scrollCue,
      bubble,
      canvas,
      glow,
      grid,
    ].filter(Boolean);

    willChangeNodes = nodes;
    for (const n of nodes) {
      n.style.willChange = "transform, opacity, filter";
    }

    if (timeline) timeline.kill();
    timeline = gsap.timeline({
      defaults: { ease: EASE },
      onComplete: () => finishEntrance(nodes, opts.scrollY),
    });
    /* Debug / verify hooks - pause at 0 to inspect first-frame offsets */
    try {
      window.__entranceTl = timeline;
    } catch {
      /* ignore */
    }

    /*
     * Order: 1 grid → 2 3D shapes → 3 photo+name → 4 nav → 5 tabs/tagline
     * → 6 CTAs → 7 stats → 8 scroll cue
     */
    let t = 0;

    /* 1. Grid */
    if (grid) {
      timeline.fromTo(
        grid,
        {
          opacity: 0,
          scale: 1.04,
          transformOrigin: "50% 48%",
          "--grid-mask": "0%",
          immediateRender: true,
        },
        {
          opacity: 0.045,
          scale: 1,
          "--grid-mask": "140%",
          duration: dur,
          ease: "power2.out",
        },
        0
      );
    }

    /* 2. 3D floating shapes — 100ms after grid; longer settle; outside-in stagger */
    const shapeDur = 1.6 * durScale;
    const shapeStagger = (mode === "compressed" ? 0.065 : 0.13) * 1;
    const shapesAt = 0.1;
    queueHero3dEntrance(timeline, {
      at: shapesAt,
      dur: shapeDur,
      stagger: shapeStagger,
      canvas,
      glow,
    });

    /* 3. Profile + name — after shapes have started assembling */
    t = shapesAt + 0.22;
    if (photo) {
      travel(timeline, photo, {
        at: t,
        dur,
        from: { x: -90, opacity: 0, filter: "blur(14px)" },
        to: { x: 0, opacity: 1, filter: "blur(0px)" },
      });
    }
    if (nameLines[0]) {
      travel(timeline, nameLines[0], {
        at: t,
        dur,
        from: { x: -80, opacity: 0, filter: "blur(14px)" },
        to: { x: 0, opacity: 1, filter: "blur(0px)" },
      });
    }
    if (nameLines[1]) {
      travel(timeline, nameLines[1], {
        at: t + NAME_LINE_GAP,
        dur,
        from: { x: -80, opacity: 0, filter: "blur(14px)" },
        to: { x: 0, opacity: 1, filter: "blur(0px)" },
      });
    }

    /* 4. Navbar */
    t += groupGap;
    if (nav) {
      travel(timeline, nav, {
        at: t,
        dur,
        from: { y: -55, opacity: 0, filter: "blur(14px)" },
        to: { y: 0, opacity: 1, filter: "blur(0px)" },
      });
    }
    if (hire) {
      gsap.set(hire, { opacity: 1, clearProps: "visibility" });
    }

    /* 5. Role tabs → tagline */
    t += groupGap;
    if (tabs) {
      travel(timeline, tabs, {
        at: t,
        dur,
        from: { y: 65, opacity: 0, filter: "blur(14px)" },
        to: { y: 0, opacity: 1, filter: "blur(0px)" },
      });
    }

    t += groupGap;
    if (tagline) {
      travel(timeline, tagline, {
        at: t,
        dur,
        from: { y: 50, opacity: 0, filter: "blur(14px)" },
        to: { y: 0, opacity: 1, filter: "blur(0px)" },
      });
    }

    /* 6. CTAs */
    t += groupGap;
    ctas.forEach((btn, i) => {
      travel(timeline, btn, {
        at: t + i * btnGap,
        dur,
        from: { y: 60, opacity: 0, filter: "blur(14px)" },
        to: { y: 0, opacity: 1, filter: "blur(0px)" },
      });
    });

    /* 7. Stat cards + foam */
    t += groupGap + Math.max(0, ctas.length - 1) * btnGap;
    stats.forEach((card, i) => {
      travel(timeline, card, {
        at: t + i * cardGap,
        dur,
        from: { y: 75, opacity: 0, filter: "blur(14px)" },
        to: { y: 0, opacity: 1, filter: "blur(0px)" },
      });
    });

    t += groupGap + Math.max(0, stats.length - 1) * cardGap;
    if (bubble) {
      travel(timeline, bubble, {
        at: t,
        dur,
        from: {
          x: -110,
          rotation: -5,
          opacity: 0,
          filter: "blur(14px)",
        },
        to: {
          x: 0,
          rotation: 0,
          opacity: 1,
          filter: "blur(0px)",
        },
      });
    }

    /* 8. Scroll cue last */
    t += groupGap;
    if (scrollCue) {
      travel(timeline, scrollCue, {
        at: t,
        dur,
        from: { y: 40, opacity: 0, filter: "blur(14px)" },
        to: { y: 0, opacity: 1, filter: "blur(0px)" },
      });
    }
  };

  /**
   * @param {HTMLElement[]} nodes
   * @param {number} [scrollY]
   */
  const finishEntrance = (nodes, scrollY) => {
    const html = document.documentElement;
    html.classList.remove("entrance-pending");
    html.classList.add("intro-done", "entrance-done");

    for (const n of nodes) {
      if (!n) continue;
      gsap.set(n, { clearProps: "all" });
      n.style.willChange = "auto";
    }
    willChangeNodes = [];

    /* Photo: strip any leftover entrance scale/x/blur so geometry stays 1:1 */
    const settledPhoto = document.querySelector("[data-hero-photo]");
    if (settledPhoto) {
      gsap.set(settledPhoto, { clearProps: "all" });
    }

    /* Explicitly restore Hire me in case a parent clearProps raced */
    const hire = document.querySelector(".nav > .nav-hire");
    if (hire) {
      hire.style.opacity = "";
      hire.style.visibility = "";
      hire.style.transform = "";
      hire.style.filter = "";
    }

    try {
      window.__hero3dEntrance?.settle();
    } catch {
      /* scene not ready */
    }

    removeGridLayer();
    markSettledTiles();
    unlockScroll(scrollY);

    try {
      sessionStorage.setItem(ENTRANCE_FLAG, "1");
    } catch {
      /* private mode */
    }

    document.dispatchEvent(new CustomEvent("entrance:done"));
    timeline = null;
  };

  const clearWillChange = () => {
    for (const n of willChangeNodes) {
      if (n) n.style.willChange = "auto";
    }
    willChangeNodes = [];
  };

  return { arm, play, settle, shouldSkip };
}

/**
 * 3D hero shapes + canvas — background layer, before foreground.
 * Per-mesh entranceProgress is gated in scene3d so idle bob cannot fight GSAP.
 *
 * @param {gsap.core.Timeline} tl
 * @param {{
 *   at: number,
 *   dur: number,
 *   stagger: number,
 *   canvas: HTMLElement | null,
 *   glow: HTMLElement | null,
 * }} opts
 */
function queueHero3dEntrance(tl, opts) {
  const { at, dur, stagger, canvas, glow } = opts;

  /* Canvas CSS shell: painted but frosted so frame 1 shows offset silhouettes */
  if (canvas) {
    travel(tl, canvas, {
      at,
      dur,
      from: {
        opacity: 0.55,
        scale: 0.92,
        filter: "blur(18px)",
      },
      to: {
        opacity: 1,
        scale: 1,
        filter: "blur(0px)",
      },
    });
  }
  if (glow) {
    travel(tl, glow, {
      at,
      dur,
      from: {
        xPercent: -50,
        yPercent: -50,
        opacity: 0,
        scale: 1.04,
        filter: "blur(14px)",
      },
      to: {
        xPercent: -50,
        yPercent: -50,
        opacity: 1,
        scale: 1,
        filter: "blur(0px)",
      },
    });
  }

  const wireShapes = (api) => {
    const shapes = api.getShapesOutsideIn?.() || [];
    shapes.forEach((proxy, i) => {
      tl.fromTo(
        proxy,
        { entranceProgress: 0, immediateRender: true },
        {
          entranceProgress: 1,
          duration: dur,
          ease: EASE,
          onComplete: () => {
            try {
              /* Idle bob starts only after this shape's entrance settles */
              api.unlockFloat?.(proxy.id);
            } catch {
              /* ignore */
            }
          },
        },
        at + i * stagger
      );
    });
  };

  const api = typeof window !== "undefined" ? window.__hero3dEntrance : null;
  if (api?.getShapesOutsideIn) {
    wireShapes(api);
    return;
  }

  /* Scene may boot after the timeline starts — attach when ready */
  const onReady = () => {
    document.removeEventListener("hero3d:ready", onReady);
    const late = window.__hero3dEntrance;
    if (!late?.getShapesOutsideIn) return;
    if (!tl || tl.progress() >= 1) {
      late.settle?.();
      return;
    }
    wireShapes(late);
  };
  document.addEventListener("hero3d:ready", onReady, { once: true });
}

/**
 * Explicit fromTo travel. Never .from() / .to() for position.
 * Opacity → 1 by 60%; blur → 0 by 80%; transform over full duration.
 *
 * @param {gsap.core.Timeline} tl
 * @param {HTMLElement} el
 * @param {{
 *   at: number,
 *   dur: number,
 *   from: Record<string, unknown>,
 *   to: Record<string, unknown>,
 *   skipBlur?: boolean,
 * }} cfg
 */
function travel(tl, el, cfg) {
  const { at, dur, from, to, skipBlur } = cfg;

  const fromXform = { ...from };
  const toXform = { ...to };
  delete fromXform.opacity;
  delete fromXform.filter;
  delete toXform.opacity;
  delete toXform.filter;

  /* Transform — full duration, explicit both ends */
  tl.fromTo(
    el,
    { ...fromXform, immediateRender: true },
    { ...toXform, duration: dur, ease: EASE },
    at
  );

  /* Opacity — reaches 1 at 60%, then holds */
  tl.fromTo(
    el,
    { opacity: Number(from.opacity) || 0, immediateRender: true },
    { opacity: Number(to.opacity) ?? 1, duration: dur * 0.6, ease: "none" },
    at
  );

  if (skipBlur) {
    el.style.filter = "none";
    return;
  }

  /* Blur via proxy — string filter tweens are unreliable; resolve by 80% */
  const blurFrom = parseBlurPx(String(from.filter || "blur(14px)"));
  const blurTo = parseBlurPx(String(to.filter || "blur(0px)"));
  const blurProxy = { b: blurFrom };
  el.style.filter = `blur(${blurFrom}px)`;
  tl.fromTo(
    blurProxy,
    { b: blurFrom, immediateRender: true },
    {
      b: blurTo,
      duration: dur * 0.8,
      ease: "none",
      onUpdate: () => {
        el.style.filter = `blur(${blurProxy.b}px)`;
      },
    },
    at
  );
}

/** @param {string} filter */
function parseBlurPx(filter) {
  const m = String(filter).match(/blur\(([\d.]+)px\)/);
  return m ? Number(m[1]) : 0;
}

function tagEntranceItems() {
  const map = [
    ["[data-hero-photo]", "entrance-item from-left"],
    [".hero-name .line", "entrance-item from-left"],
    ["[data-nav]", "entrance-item from-top"],
    [".hero-switcher-track", "entrance-item from-bottom"],
    [".hero-tagline", "entrance-item from-bottom"],
    [".hero-cta .btn-primary", "entrance-item from-bottom"],
    [".hero-cta .btn-secondary", "entrance-item from-bottom"],
    [".hero-stats .stat-tile", "entrance-item from-bottom"],
    [".hero .scroll-pill", "entrance-item from-bottom"],
    [".hero-brand .bubble-strip", "entrance-item from-left"],
    ["#hero-canvas", "entrance-item from-right"],
    [".hero-glow", "entrance-item from-right"],
  ];
  for (const [sel, cls] of map) {
    document.querySelectorAll(sel).forEach((el) => {
      cls.split(/\s+/).forEach((c) => el.classList.add(c));
    });
  }
}

function ensureGridLayer() {
  let el = document.querySelector("[data-entrance-grid]");
  if (el) return el;
  el = document.createElement("div");
  el.className = "site-grid-rise";
  el.setAttribute("data-entrance-grid", "");
  el.setAttribute("aria-hidden", "true");
  document.body.prepend(el);
  return el;
}

function removeGridLayer() {
  document.querySelector("[data-entrance-grid]")?.remove();
}

function markSettledTiles() {
  document
    .querySelectorAll(".hero-identity, .hero-cta, .hero-stats")
    .forEach((el) => el.classList.add("is-in"));
}

/** @param {number} [scrollY] */
function unlockScroll(scrollY) {
  document.body.style.overflow = "";
  document.documentElement.style.overflow = "";
  if (typeof scrollY === "number") {
    window.scrollTo(0, scrollY);
  }
}

/**
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {(p: number) => number}
 */
function cssCubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solveX = (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return t;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let t0 = 0;
    let t1 = 1;
    t = x;
    for (let i = 0; i < 20; i++) {
      const xEst = sampleX(t);
      if (Math.abs(xEst - x) < 1e-6) return t;
      if (x > xEst) t0 = t;
      else t1 = t;
      t = (t0 + t1) * 0.5;
    }
    return t;
  };
  return (p) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return sampleY(solveX(p));
  };
}

/**
 * @param {ReturnType<typeof useHomeEntrance>} api
 */
export function bindIntroEntrance(api) {
  document.documentElement.classList.add("js-ready");

  try {
    window.__homeEntrance = api;
  } catch {
    /* ignore */
  }

  if (api.shouldSkip) {
    api.settle();
    return;
  }

  api.arm();

  let started = false;
  document.addEventListener("intro:entrance", (e) => {
    if (started) return;
    started = true;
    const detail = /** @type {CustomEvent} */ (e).detail || {};
    api.play({
      mode: detail.mode === "compressed" ? "compressed" : "full",
      scrollY: detail.scrollY,
    });
  });
}
