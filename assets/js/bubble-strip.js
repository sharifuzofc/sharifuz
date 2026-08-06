"use strict";

/**
 * Site-wide atmospheric particles — one canvas + shared rAF per strip.
 * Soft motes rise with a fade envelope; never pop in/out.
 * Gated by IntersectionObserver + document.visibilityState.
 */
(function initBubbleStrips() {
  const roots = [...document.querySelectorAll("[data-bubble-strip]")];
  if (!roots.length) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileMq = matchMedia("(max-width: 1023px)");

  const TINTS = [
    [56, 189, 248],
    [52, 211, 153],
    [167, 139, 250],
    [251, 146, 60],
  ];

  let rafId = 0;
  let lastT = 0;
  let geometryDirty = true;

  /** @type {Strip[]} */
  const strips = [];

  /**
   * @typedef {{
   *   el: HTMLElement,
   *   canvas: HTMLCanvasElement,
   *   ctx: CanvasRenderingContext2D,
   *   particles: Particle[],
   *   visible: boolean,
   *   w: number,
   *   h: number,
   *   dpr: number,
   *   isHero: boolean,
   * }} Strip
   */

  /**
   * @typedef {{
   *   x: number,
   *   y: number,
   *   baseX: number,
   *   size: number,
   *   targetOp: number,
   *   life: number,
   *   duration: number,
   *   amp: number,
   *   phase: number,
   *   omega: number,
   *   tint: number[],
   *   travel: number,
   *   startY: number,
   * }} Particle
   */

  function particleCount() {
    const area = Math.max(1, innerWidth * innerHeight);
    return Math.max(12, Math.min(40, Math.round(area / 45000)));
  }

  function sizeRange() {
    return mobileMq.matches
      ? { min: 1.5, max: 3.5 }
      : { min: 2, max: 5 };
  }

  /** Opacity envelope: fade in 0–15%, hold, fade out 70–100%. */
  function lifeEnvelope(p) {
    if (p < 0.15) return p / 0.15;
    if (p > 0.7) return (1 - p) / 0.3;
    return 1;
  }

  /**
   * @param {Strip} strip
   * @param {Particle} [reuse]
   * @returns {Particle}
   */
  function spawnParticle(strip, reuse) {
    const { min, max } = sizeRange();
    const size = min + Math.random() * (max - min);
    const duration = 12 + Math.random() * 13; /* 12–25s full life */
    const travel = strip.h + size * 4;
    const startY = strip.h + size + Math.random() * size * 2;
    const baseX = Math.random() * strip.w;
    const tint =
      Math.random() < 0.22
        ? TINTS[(Math.random() * TINTS.length) | 0]
        : TINTS[0];
    const p = reuse || /** @type {Particle} */ ({});
    p.x = baseX;
    p.y = startY;
    p.baseX = baseX;
    p.size = size;
    p.targetOp = 0.15 + Math.random() * 0.25; /* 0.15–0.40 */
    p.life = Math.random(); /* stagger initial ages so field isn't synced */
    p.duration = duration;
    p.amp = 4 + Math.random() * 14; /* < 20px wander */
    p.phase = Math.random() * Math.PI * 2;
    p.omega = (Math.PI * 2) / (4 + Math.random() * 6);
    p.tint = tint;
    p.travel = travel;
    p.startY = startY;
    return p;
  }

  /**
   * @param {HTMLElement} el
   * @returns {Strip}
   */
  function buildStrip(el) {
    el.replaceChildren();
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "sb-canvas";
    el.appendChild(canvas);
    const ctx = canvas.getContext("2d", { alpha: true });
    const isHero =
      el.classList.contains("hero-particles") || !!el.closest(".hero-visual");

    /** @type {Strip} */
    const strip = {
      el,
      canvas,
      ctx: /** @type {CanvasRenderingContext2D} */ (ctx),
      particles: [],
      visible: false,
      w: 1,
      h: 1,
      dpr: 1,
      isHero,
    };
    resizeStrip(strip);
    const n = particleCount();
    strip.particles = new Array(n);
    for (let i = 0; i < n; i++) strip.particles[i] = spawnParticle(strip);
    if (reduceMotion) paintStatic(strip);
    return strip;
  }

  /** @param {Strip} strip */
  function resizeStrip(strip) {
    const r = strip.el.getBoundingClientRect();
    let w = Math.max(1, Math.round(r.width || strip.el.clientWidth || 1));
    let h = Math.max(1, Math.round(r.height || strip.el.clientHeight || 1));
    /* Section fields: viewport-tall bitmap at the top of the section */
    if (!strip.isHero) {
      const sectionH = Math.max(
        1,
        Math.round(strip.el.offsetHeight || r.height || 1)
      );
      w = Math.max(1, Math.round(strip.el.clientWidth || r.width || 1));
      h = Math.max(1, Math.min(sectionH, Math.round(innerHeight || 1)));
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    strip.w = w;
    strip.h = h;
    strip.dpr = dpr;
    const canvas = strip.canvas;
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    strip.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** @param {Strip} strip */
  function paintStatic(strip) {
    const { ctx, w, h, particles } = strip;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      /* Rest mid-life so static motes are visible but calm */
      const progress = 0.35 + (i / particles.length) * 0.3;
      const y = p.startY - progress * p.travel;
      const x = p.baseX + Math.sin(p.phase) * p.amp * 0.35;
      const scale = 1 + 0.15 * progress;
      const op = p.targetOp * lifeEnvelope(progress);
      drawMote(ctx, x, y, p.size * scale, p.tint, op);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} diameter
   * @param {number[]} tint
   * @param {number} op
   */
  function drawMote(ctx, x, y, diameter, tint, op) {
    if (op < 0.01 || diameter < 0.4) return;
    const r = diameter * 0.5;
    const [cr, cg, cb] = tint;
    /* Tight radial — reads as a fine mote, not a soft blob */
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${cr},${cg},${cb},${op.toFixed(3)})`);
    g.addColorStop(0.65, `rgba(${cr},${cg},${cb},${(op * 0.55).toFixed(3)})`);
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    ctx.beginPath();
    ctx.fillStyle = g;
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /** @param {Strip} strip @param {number} dt */
  function updateStrip(strip, dt) {
    const { ctx, w, h, particles } = strip;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.life += dt / p.duration;
      if (p.life >= 1) {
        spawnParticle(strip, p);
        p.life = 0;
      }
      const progress = p.life;
      const y = p.startY - progress * p.travel;
      const x =
        p.baseX + Math.sin(progress * p.omega * p.duration + p.phase) * p.amp;
      const scale = 1 + 0.15 * progress;
      const op = p.targetOp * lifeEnvelope(progress);
      drawMote(ctx, x, y, p.size * scale, p.tint, op);
    }
  }

  function anyVisible() {
    if (document.hidden) return false;
    for (let i = 0; i < strips.length; i++) {
      if (strips[i].visible) return true;
    }
    return false;
  }

  function ensureLoop() {
    if (reduceMotion) return;
    if (!rafId && anyVisible()) {
      lastT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function syncGeometry() {
    if (!geometryDirty) return;
    for (let i = 0; i < strips.length; i++) {
      if (strips[i].visible) resizeStrip(strips[i]);
    }
    geometryDirty = false;
  }

  /** @param {number} now */
  function tick(now) {
    rafId = 0;
    if (reduceMotion || !anyVisible()) {
      lastT = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastT) / 1000) || 0.016;
    lastT = now;
    syncGeometry();

    for (let i = 0; i < strips.length; i++) {
      if (strips[i].visible) updateStrip(strips[i], dt);
    }

    if (anyVisible()) rafId = requestAnimationFrame(tick);
  }

  roots.forEach((el) => {
    strips.push(buildStrip(el));
  });

  const stripByEl = new Map();
  strips.forEach((s) => stripByEl.set(s.el, s));

  const io = new IntersectionObserver(
    (entries) => {
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const strip = stripByEl.get(entry.target);
        if (!strip) continue;
        strip.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        if (strip.visible) {
          geometryDirty = true;
          if (reduceMotion) {
            resizeStrip(strip);
            paintStatic(strip);
          }
        }
      }
      if (anyVisible()) ensureLoop();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { root: null, rootMargin: "48px 0px", threshold: 0 }
  );

  strips.forEach((s) => io.observe(s.el));

  addEventListener(
    "scroll",
    () => {
      geometryDirty = true;
    },
    { passive: true }
  );

  let resizeT = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      for (let i = 0; i < strips.length; i++) {
        const wasVisible = strips[i].visible;
        const el = strips[i].el;
        io.unobserve(el);
        stripByEl.delete(el);
        strips[i] = buildStrip(el);
        strips[i].visible = wasVisible;
        stripByEl.set(el, strips[i]);
        io.observe(el);
        if (reduceMotion && wasVisible) paintStatic(strips[i]);
      }
      geometryDirty = true;
      ensureLoop();
    }, 120);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      geometryDirty = true;
      ensureLoop();
      if (reduceMotion) {
        strips.forEach((s) => {
          if (s.visible) {
            resizeStrip(s);
            paintStatic(s);
          }
        });
      }
    }
  });

  requestAnimationFrame(() => {
    strips.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      s.visible = r.bottom > 0 && r.top < innerHeight;
      if (s.visible) {
        resizeStrip(s);
        if (reduceMotion) paintStatic(s);
      }
    });
    ensureLoop();
  });
})();
