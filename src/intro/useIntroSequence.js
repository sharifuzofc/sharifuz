/**
 * Intro sequence state + GSAP timeline orchestration.
 * Vanilla hook-shaped API (not React).
 */

import gsap from "gsap";

export const INTRO_FLAG = "introPlayed";
export const INTRO_FLAG_ALT = "introSeen";
export const INTRO_DURATION = 7.25;
export const FAILSAFE_MS = 10000;

/** CSS cubic-bezier(0.16, 1, 0.3, 1) - sharp start, long luxurious settle */
const EYE_OPEN_EASE = cssCubicBezier(0.16, 1, 0.3, 1);
const SLIT_EASE = "power2.out";
const IGNITE_EASE = "power2.out";
const ARC_EASE = "power4.in";

/**
 * @returns {{
 *   shouldPlay: boolean,
 *   reducedMotion: boolean,
 *   markPlayed: () => void,
 *   createTimeline: (ctx: IntroTimelineContext) => gsap.core.Timeline,
 *   disposeTimeline: (tl: gsap.core.Timeline | null) => void,
 * }}
 */
export function useIntroSequence() {
  const reducedMotion = (() => {
    try {
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  })();

  const hasPlayed = (() => {
    try {
      return !!(
        sessionStorage.getItem(INTRO_FLAG) ||
        sessionStorage.getItem(INTRO_FLAG_ALT)
      );
    } catch {
      return true;
    }
  })();

  const shouldPlay = !hasPlayed && !reducedMotion;

  const markPlayed = () => {
    try {
      sessionStorage.setItem(INTRO_FLAG, "true");
      sessionStorage.setItem(INTRO_FLAG_ALT, "1");
    } catch {
      /* private mode */
    }
  };

  /**
   * @param {IntroTimelineContext} ctx
   */
  const createTimeline = (ctx) => {
    const {
      root,
      eyes,
      pools,
      grounds = [],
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
      onReveal,
      onEntrance,
      onComplete,
      onGlowSpike,
    } = ctx;

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      onComplete: () => {
        clearWillChange(ctx);
        onComplete?.();
      },
    });

    /* Initial state - pools are CSS-centred in .pool-anchor; GSAP only opacity/scale */
    gsap.set(root, { opacity: 1 });
    gsap.set(pools, {
      opacity: 0,
      scale: 0.4,
      transformOrigin: "50% 50%",
    });
    if (grounds.length) gsap.set(grounds, { opacity: 0 });
    gsap.set(flares, {
      opacity: 0,
      scaleX: 0.3,
      xPercent: -50,
      yPercent: -50,
      transformOrigin: "50% 50%",
    });
    gsap.set(slits, {
      opacity: 0,
      scaleX: 0,
      xPercent: -50,
      yPercent: -50,
      transformOrigin: "50% 50%",
    });
    gsap.set(lids, { scaleY: 0, transformOrigin: "50% 50%" });
    gsap.set(irises, { opacity: 0 });
    gsap.set(glowGroups, { opacity: 0.45 });
    if (caret) gsap.set(caret, { opacity: 0.35 });
    if (check) gsap.set(check, { strokeDashoffset: 24 });
    gsap.set(arc, { opacity: 0, scaleX: 0, transformOrigin: "0% 50%" });
    gsap.set(arcSecondaries, { opacity: 0, scaleX: 0, transformOrigin: "0% 50%" });
    gsap.set(flash, { opacity: 0 });
    if (eyes) {
      gsap.set(eyes, {
        xPercent: -50,
        yPercent: -50,
        scale: 1,
        opacity: 1,
        transformOrigin: "50% 50%",
      });
    }
    gsap.set(logo, {
      opacity: 1,
      scale: 0.92,
      xPercent: -50,
      yPercent: 0,
      transformOrigin: "50% 0%",
    });
    if (logoGlow) gsap.set(logoGlow, { opacity: 0, scale: 0.7 });
    if (logoPrompt) gsap.set(logoPrompt, { opacity: 0 });
    if (logoText) gsap.set(logoText, { opacity: 0 });
    gsap.set(stage, { scale: 1, opacity: 1, transformOrigin: "50% 50%" });
    if (progress) {
      gsap.set(progress, { scaleX: 0, transformOrigin: "0% 50%" });
    }

    applyWillChange(ctx);

    /* Progress hairline - linear fill across the full sequence */
    if (progress) {
      tl.to(
        progress,
        { scaleX: 1, duration: INTRO_DURATION, ease: "none" },
        0
      );
    }

    /* 0.0 - 0.7s: darkness - black holds */

    /* 0.7 - 1.9s: IGNITION - 1200ms, 120ms L→R stagger, stretched flicker */
    ignitePool(tl, pools[0], flares[0], 0.7);
    ignitePool(tl, pools[1], flares[1], 0.82);

    /* 1.9 - 2.6s: SLIT FORMS - core line draws centre → full width */
    slits.forEach((slit, i) => {
      const at = 1.9 + i * 0.08;
      tl.to(
        slit,
        { opacity: 1, scaleX: 1, duration: 0.62, ease: SLIT_EASE },
        at
      );
    });

    /* 2.6 - 4.2s: THE OPEN - 1600ms; irises in the second half only */
    tl.to(lids, { scaleY: 1, duration: 1.6, ease: EYE_OPEN_EASE }, 2.6);
    tl.to(slits, { opacity: 0, duration: 0.4, ease: "power2.in" }, 2.75);
    /* Irises appear after the lid is already visibly opening (~halfway) */
    tl.to(irises, { opacity: 1, duration: 0.85, ease: IGNITE_EASE }, 3.4);
    tl.to(glowGroups, { opacity: 1, duration: 1.0, ease: IGNITE_EASE }, 3.45);
    tl.to(
      pools,
      {
        opacity: 0.58,
        scale: 1.08,
        duration: 0.85,
        ease: IGNITE_EASE,
      },
      2.7
    );
    tl.to(
      pools,
      {
        opacity: 0.48,
        scale: 1,
        duration: 0.55,
        ease: IGNITE_EASE,
      },
      3.55
    );
    if (grounds.length) {
      tl.to(grounds, { opacity: 0.12, duration: 0.7, ease: IGNITE_EASE }, 3.4);
    }
    tl.to(flares, { opacity: 0.08, duration: 0.5, ease: IGNITE_EASE }, 2.75);

    /* 4.2 - 5.0s: IRIS LOCK - spin then settle; 250ms hold at end */
    if (rings?.length) {
      rings.forEach((ring, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        const deg = dir * (120 + i * 40);
        tl.to(
          ring,
          {
            rotation: deg * 0.82,
            duration: 0.4,
            ease: "none",
            transformOrigin: "50% 50%",
          },
          4.2
        );
        tl.to(
          ring,
          {
            rotation: deg,
            duration: 0.15,
            ease: "power3.out",
            transformOrigin: "50% 50%",
          },
          4.6
        );
      });
    }
    if (brackets) {
      tl.to(
        brackets,
        {
          rotation: 22,
          duration: 0.4,
          ease: "none",
          transformOrigin: "50% 50%",
        },
        4.2
      );
      tl.to(
        brackets,
        {
          rotation: 28,
          duration: 0.15,
          ease: "power3.out",
          transformOrigin: "50% 50%",
        },
        4.6
      );
    }
    if (scans?.length) {
      scans.forEach((scan, i) => {
        tl.fromTo(
          scan,
          { scale: 0.55, opacity: 0.15 },
          {
            scale: 1,
            opacity: Number(scan.getAttribute("opacity")) || 0.5,
            duration: 0.5,
            ease: IGNITE_EASE,
            transformOrigin: "50% 50%",
          },
          4.2 + i * 0.08
        );
      });
    }
    if (check) {
      tl.to(
        check,
        { strokeDashoffset: 0, duration: 0.5, ease: IGNITE_EASE },
        4.2
      );
    }
    if (caret) {
      tl.to(caret, { opacity: 1, duration: 0.22, ease: IGNITE_EASE }, 4.25);
      tl.to(
        caret,
        { opacity: 0.25, duration: 0.12, yoyo: true, repeat: 2, ease: "steps(1)" },
        4.5
      );
    }
    tl.to(glowGroups, { opacity: 1, duration: 0.5, ease: IGNITE_EASE }, 4.25);
    /* 4.75 - 5.0s: HOLD - intentional stillness before the blink */

    /*
     * BLINK + ARC + LOGO + FADE (from hold end at 5.0s)
     * +0.00-0.28 close · +0.28-0.42 closed hold · +0.42-0.78 reopen
     * +0.78-1.10 arc · +1.10-1.75 logo · +1.75-2.25 fade (500ms handoff)
     */
    const B = 5.0;

    /* CLOSE - synced lids; light stays as slits; pools dim with the lid */
    tl.to(
      lids,
      {
        scaleY: 0,
        scaleX: 1.02,
        duration: 0.28,
        ease: "power2.in",
        transformOrigin: "50% 50%",
      },
      B
    );
    tl.to(irises, { opacity: 0.15, duration: 0.28, ease: "power2.in" }, B);
    tl.to(glowGroups, { opacity: 0.15, duration: 0.28, ease: "power2.in" }, B);
    tl.to(
      pools,
      { opacity: 0.12, scale: 0.92, duration: 0.28, ease: "power2.in" },
      B
    );
    if (grounds.length) {
      tl.to(grounds, { opacity: 0.03, duration: 0.28, ease: "power2.in" }, B);
    }
    tl.to(flares, { opacity: 0.04, duration: 0.28, ease: "power2.in" }, B);
    /* Slit returns - eye closes, light does not die */
    tl.to(
      slits,
      {
        opacity: 1,
        scaleX: 1,
        duration: 0.28,
        ease: "power2.in",
        xPercent: -50,
        yPercent: -50,
      },
      B
    );

    /* CLOSED HOLD - 140ms of only the two glowing slits */

    /* REOPEN - same luxurious curve as the first open; glow overshoots */
    tl.to(
      lids,
      {
        scaleY: 1,
        scaleX: 1,
        duration: 0.36,
        ease: EYE_OPEN_EASE,
        transformOrigin: "50% 50%",
      },
      B + 0.42
    );
    tl.to(irises, { opacity: 1, duration: 0.36, ease: IGNITE_EASE }, B + 0.42);
    tl.to(glowGroups, { opacity: 1, duration: 0.28, ease: IGNITE_EASE }, B + 0.42);
    tl.to(
      pools,
      { opacity: 0.58, scale: 1.15, duration: 0.22, ease: IGNITE_EASE },
      B + 0.42
    );
    tl.to(
      pools,
      { opacity: 0.48, scale: 1, duration: 0.2, ease: IGNITE_EASE },
      B + 0.64
    );
    if (grounds.length) {
      tl.to(grounds, { opacity: 0.12, duration: 0.3, ease: IGNITE_EASE }, B + 0.45);
    }
    tl.to(flares, { opacity: 0.08, duration: 0.3, ease: IGNITE_EASE }, B + 0.45);
    tl.to(slits, { opacity: 0, duration: 0.22, ease: "power2.in" }, B + 0.5);

    /* ENERGY ARC - keep fast */
    tl.set(arc, { opacity: 1, scaleX: 0 }, B + 0.78);
    tl.to(arc, { scaleX: 1, duration: 0.28, ease: ARC_EASE }, B + 0.78);
    arcSecondaries.forEach((line, i) => {
      tl.set(
        line,
        { opacity: 0.18 + i * 0.04, scaleX: 0 },
        B + 0.78 + i * 0.015
      );
      tl.to(
        line,
        { scaleX: 1, duration: 0.26 + i * 0.02, ease: ARC_EASE },
        B + 0.8 + i * 0.02
      );
    });
    tl.call(() => onGlowSpike?.(0), null, B + 0.84);
    tl.call(() => onGlowSpike?.(1), null, B + 0.96);
    tl.to(
      [arc, ...arcSecondaries],
      { opacity: 0, duration: 0.12, ease: "power2.in" },
      B + 1.02
    );

    /* LOGO RESOLVE - below eyes; eyes recede to frame the mark */
    if (eyes) {
      tl.to(
        eyes,
        {
          opacity: 0.45,
          scale: 0.94,
          duration: 0.45,
          ease: IGNITE_EASE,
          transformOrigin: "50% 50%",
        },
        B + 1.1
      );
    }
    tl.to(
      logo,
      { scale: 1, duration: 0.35, ease: EYE_OPEN_EASE },
      B + 1.1
    );
    if (logoGlow) {
      tl.to(
        logoGlow,
        { opacity: 0.32, scale: 1, duration: 0.4, ease: IGNITE_EASE },
        B + 1.1
      );
      tl.to(
        logoGlow,
        { opacity: 0.14, duration: 0.28, ease: IGNITE_EASE },
        B + 1.45
      );
    }
    if (logoPrompt) {
      tl.to(
        logoPrompt,
        { opacity: 1, duration: 0.35, ease: EYE_OPEN_EASE },
        B + 1.1
      );
    }
    if (logoText) {
      tl.to(
        logoText,
        { opacity: 1, duration: 0.35, ease: EYE_OPEN_EASE },
        B + 1.18
      );
    }

    /* FADE OUT - 500ms; home entrance starts ~200ms in (overlay ≈40%) */
    tl.call(() => onReveal?.(), null, B + 1.75);
    tl.call(() => onEntrance?.({ mode: "full" }), null, B + 1.95);
    tl.to(
      stage,
      { scale: 1.06, opacity: 0, duration: 0.5, ease: "power2.inOut" },
      B + 1.75
    );
    tl.to(root, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, B + 1.75);

    return tl;
  };

  const disposeTimeline = (tl) => {
    if (tl) {
      tl.kill();
    }
  };

  return {
    shouldPlay,
    reducedMotion,
    markPlayed,
    createTimeline,
    disposeTimeline,
  };
}

/**
 * Glow bloom + stretched power-stabilise flicker (opacity/scale only).
 * @param {gsap.core.Timeline} tl
 * @param {HTMLElement | undefined} pool
 * @param {HTMLElement | undefined} flare
 * @param {number} start
 */
function ignitePool(tl, pool, flare, start) {
  if (!pool) return;

  /* Slow swell out of the void - ~1.0s within the 1.2s ignition window */
  tl.fromTo(
    pool,
    { opacity: 0, scale: 0.35 },
    {
      opacity: 0.4,
      scale: 0.82,
      duration: 0.35,
      ease: IGNITE_EASE,
    },
    start
  );

  /* Deliberate pulse - longer windows so it reads as intent, not a glitch */
  tl.to(pool, { opacity: 0.28, duration: 0.12, ease: "none" }, start + 0.35);
  tl.to(pool, { opacity: 0.46, duration: 0.14, ease: "none" }, start + 0.47);
  tl.to(pool, { opacity: 0.34, duration: 0.12, ease: "none" }, start + 0.61);
  tl.to(
    pool,
    {
      opacity: 0.42,
      scale: 1,
      duration: 0.45,
      ease: IGNITE_EASE,
    },
    start + 0.73
  );

  if (flare) {
    tl.fromTo(
      flare,
      { opacity: 0, scaleX: 0.2, xPercent: -50, yPercent: -50 },
      {
        opacity: 0.16,
        scaleX: 1,
        xPercent: -50,
        yPercent: -50,
        duration: 0.9,
        ease: IGNITE_EASE,
      },
      start + 0.08
    );
    tl.to(flare, { opacity: 0.1, duration: 0.35, ease: IGNITE_EASE }, start + 0.95);
  }
}

/**
 * WebKit-style cubic-bezier → GSAP ease function.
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

/** @param {IntroTimelineContext} ctx */
function applyWillChange(ctx) {
  const nodes = [
    ctx.eyes,
    ...ctx.pools,
    ...(ctx.grounds || []),
    ...ctx.flares,
    ...ctx.slits,
    ...ctx.lids,
    ...ctx.irises,
    ctx.arc,
    ...ctx.arcSecondaries,
    ctx.flash,
    ctx.logo,
    ctx.logoGlow,
    ctx.logoPrompt,
    ctx.logoText,
    ctx.stage,
    ctx.progress,
  ].filter(Boolean);
  for (const n of nodes) {
    n.style.willChange = "transform, opacity";
  }
}

/** @param {IntroTimelineContext} ctx */
function clearWillChange(ctx) {
  const nodes = [
    ctx.eyes,
    ...ctx.pools,
    ...(ctx.grounds || []),
    ...ctx.flares,
    ...ctx.slits,
    ...ctx.lids,
    ...ctx.irises,
    ctx.arc,
    ...ctx.arcSecondaries,
    ctx.flash,
    ctx.logo,
    ctx.logoGlow,
    ctx.logoPrompt,
    ctx.logoText,
    ctx.stage,
    ctx.progress,
  ].filter(Boolean);
  for (const n of nodes) {
    n.style.willChange = "auto";
  }
}

/**
 * @typedef {object} IntroTimelineContext
 * @property {HTMLElement} root
 * @property {HTMLElement | null} [eyes]
 * @property {HTMLElement[]} pools
 * @property {HTMLElement[]} [grounds]
 * @property {HTMLElement[]} flares
 * @property {HTMLElement[]} slits
 * @property {SVGElement[]} lids
 * @property {SVGElement[]} irises
 * @property {SVGElement[]} glowGroups
 * @property {SVGElement | null} caret
 * @property {SVGElement | null} check
 * @property {SVGElement[]} rings
 * @property {SVGElement | null} brackets
 * @property {SVGElement[]} scans
 * @property {HTMLElement} arc
 * @property {HTMLElement[]} arcSecondaries
 * @property {HTMLElement} flash
 * @property {HTMLElement} logo
 * @property {HTMLElement | null} [logoGlow]
 * @property {HTMLElement | null} [logoPrompt]
 * @property {HTMLElement | null} [logoText]
 * @property {HTMLElement} stage
 * @property {HTMLElement | null} [progress]
 * @property {() => void} [onReveal]
 * @property {(opts?: { mode?: "full" | "compressed" }) => void} [onEntrance]
 * @property {() => void} [onComplete]
 * @property {(eyeIndex: number) => void} [onGlowSpike]
 */
