"use strict";

/**
 * Boot intro v7 — premium classic compile, hard ~3.0s.
 * Smooth continuous progress + soft line pour + short final type.
 */
(function initBootIntro() {
  const FLAG = "introSeen";
  const FLAG_ALT = "introPlayed";
  const FAILSAFE_MS = 4500;
  const TOTAL_MS = 2600; /* stream + type window */
  const HOLD_MS = 350;
  const LINE_STAGGER = 95;
  const CHAR_MS = 22;
  const SCROLL_MS = 200;
  const PANEL_EXIT_MS = 200;
  const WIPE_MS = 420;
  const HERO_LEAD_MS = 100;
  const MAX_LINES = 7;
  const FINAL_TEXT = "launching portfolio";
  const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
  const EASE_WIPE = "cubic-bezier(0.65, 0, 0.35, 1)";
  const root = document.documentElement;

  const finishPage = () => {
    root.classList.add("intro-done");
    root.classList.remove("awaiting-intro");
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    document.dispatchEvent(new CustomEvent("intro:done"));
  };

  const forceRemoveIntro = (node) => {
    if (!node) return;
    if (node.parentNode) node.remove();
  };

  const markSeen = () => {
    try {
      sessionStorage.setItem(FLAG, "1");
      sessionStorage.setItem(FLAG_ALT, "true");
    } catch (_) {
      /* private mode */
    }
  };

  const hasSeen = () => {
    try {
      return !!(sessionStorage.getItem(FLAG) || sessionStorage.getItem(FLAG_ALT));
    } catch (_) {
      return true;
    }
  };

  let intro = document.getElementById("intro");
  if (!intro && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBootIntro, { once: true });
    return;
  }

  if (!intro || root.classList.contains("intro-skip")) {
    if (intro) forceRemoveIntro(intro);
    finishPage();
    return;
  }

  if (hasSeen()) {
    forceRemoveIntro(intro);
    finishPage();
    return;
  }

  const term = intro.querySelector("[data-boot-term]");
  const bar = intro.querySelector("[data-boot-bar]");
  const pctEl = intro.querySelector("[data-boot-pct]");
  const scrollEl = intro.querySelector(".boot-intro__scroll");
  const panel = intro.querySelector(".boot-intro__panel");
  const skipBtn = intro.querySelector("[data-boot-skip]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = matchMedia("(max-width: 400px)").matches;

  document.body.style.overflow = "hidden";
  document.documentElement.style.overflow = "hidden";

  /* Classic 5-line compile — premium, not crowded */
  const STREAM = narrow
    ? [
        { kind: "prompt", color: "cyan", text: "$ init sharifuz.dev --mode=production" },
        { kind: "log", color: "cyan", label: "▸ web", text: "React · REST · Tailwind … ok", check: false },
        { kind: "log", color: "cyan", label: "▸ web", text: "layouts … 90+ Lighthouse", check: true },
        { kind: "log", color: "cyan", label: "▸ web", text: "auth + API … deployed", check: true },
        { kind: "log", color: "pink", label: "▸ sqa", text: "selenium · cypress · postman", check: false },
      ]
    : [
        { kind: "prompt", color: "cyan", text: "$ init sharifuz.dev --mode=production" },
        { kind: "log", color: "cyan", label: "▸ web", text: "import { React, REST, Tailwind } … ok", check: false },
        { kind: "log", color: "cyan", label: "▸ web", text: "building responsive layouts … 90+ Lighthouse", check: true },
        { kind: "log", color: "cyan", label: "▸ web", text: "auth flows + API integration … deployed", check: true },
        { kind: "log", color: "pink", label: "▸ sqa", text: "selenium.start() · cypress run · postman sync", check: false },
      ];

  let completed = false;
  let failsafeTimer = 0;
  let termOffsetY = 0;
  let progressRaf = 0;
  let scrollRaf = 0;
  let activeCaret = null;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const setBarVisual = (n) => {
    const pct = Math.max(0, Math.min(100, n));
    if (bar) bar.style.transform = `scaleX(${pct / 100})`;
    if (pctEl) pctEl.textContent = pct >= 99.95 ? "100%" : `${pct.toFixed(1)}%`;
  };

  /** Single smooth 0→100% ease-out over TOTAL_MS */
  const startProgressTween = (duration) => {
    const start = performance.now();
    cancelAnimationFrame(progressRaf);
    setBarVisual(0);
    return new Promise((resolve) => {
      const tick = (now) => {
        if (completed) {
          resolve();
          return;
        }
        const t = Math.min(1, (now - start) / duration);
        /* smoothstep-ish ease-out for premium feel */
        const eased = 1 - Math.pow(1 - t, 2.6);
        setBarVisual(eased * 100);
        if (t < 1) progressRaf = requestAnimationFrame(tick);
        else {
          setBarVisual(100);
          resolve();
        }
      };
      progressRaf = requestAnimationFrame(tick);
    });
  };

  const stampOk = (el) => {
    if (!el) return;
    el.animate(
      [
        { transform: "scale(0.7)", opacity: 0 },
        { transform: "scale(1.12)", opacity: 1, offset: 0.55 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 200, easing: EASE_OUT, fill: "forwards" }
    ).finished.catch(() => {});
  };

  const applyTermOffset = (y, animate) => {
    if (!term) return;
    if (!animate || reduceMotion) {
      term.style.transition = "none";
      term.style.transform = `translate3d(0, ${y}px, 0)`;
      return;
    }
    term.style.transition = `transform ${SCROLL_MS}ms ${EASE_OUT}`;
    term.style.transform = `translate3d(0, ${y}px, 0)`;
  };

  const scheduleScrollSync = () => {
    if (!term || !scrollEl || scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      if (completed || !term) return;
      while (term.children.length > MAX_LINES) {
        const first = term.firstElementChild;
        if (!first) break;
        const h = first.offsetHeight || 0;
        first.remove();
        if (h > 0) {
          termOffsetY += h;
          term.style.transition = "none";
          term.style.transform = `translate3d(0, ${termOffsetY}px, 0)`;
        }
      }
      const overflow = term.scrollHeight - scrollEl.clientHeight;
      const target = overflow > 0 ? -overflow : 0;
      if (Math.abs(target - termOffsetY) >= 0.5) {
        if (term.style.transition === "none") void term.offsetHeight;
        termOffsetY = target;
        applyTermOffset(termOffsetY, true);
      }
    });
  };

  const placeCaret = (row) => {
    if (activeCaret?.parentNode) activeCaret.remove();
    const caret = document.createElement("span");
    caret.className = "boot-intro__caret";
    caret.setAttribute("aria-hidden", "true");
    caret.textContent = "_";
    row.appendChild(caret);
    activeCaret = caret;
  };

  const typeInto = async (el, text) => {
    for (let i = 0; i < text.length; i++) {
      if (completed) return;
      el.textContent += text[i];
      await sleep(CHAR_MS);
    }
  };

  const destroyOverlay = () => {
    if (completed) return;
    completed = true;
    clearTimeout(failsafeTimer);
    cancelAnimationFrame(progressRaf);
    cancelAnimationFrame(scrollRaf);
    markSeen();
    try {
      clearTimeout(window.__introFailsafe);
    } catch (_) {
      /* absent */
    }

    intro = document.getElementById("intro");
    if (!intro) {
      finishPage();
      return;
    }

    let removed = false;
    const removeNow = () => {
      if (removed) return;
      removed = true;
      document.getElementById("intro")?.remove();
      root.classList.remove("awaiting-intro");
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      if (!root.classList.contains("intro-done")) finishPage();
    };

    if (panel) {
      panel.style.transition = `transform ${PANEL_EXIT_MS}ms ${EASE_WIPE}, opacity ${PANEL_EXIT_MS}ms ${EASE_WIPE}`;
      panel.style.transform = "scale(1.015)";
      panel.style.opacity = "0";
    }

    intro.addEventListener(
      "transitionend",
      (e) => {
        if (e.target === intro) removeNow();
      },
      { once: true }
    );
    intro.style.transition = `opacity ${WIPE_MS}ms ${EASE_WIPE}, transform ${WIPE_MS}ms ${EASE_WIPE}`;
    intro.classList.add("intro-done", "intro-wipe");
    intro.style.pointerEvents = "none";

    setTimeout(() => {
      if (!root.classList.contains("intro-done")) {
        root.classList.add("intro-done");
        root.classList.remove("awaiting-intro");
        document.dispatchEvent(new CustomEvent("intro:done"));
      }
    }, Math.max(0, WIPE_MS - HERO_LEAD_MS));

    setTimeout(removeNow, WIPE_MS + 80);
  };

  const bindSkip = () => {
    const onSkip = (e) => {
      e?.preventDefault();
      destroyOverlay();
    };
    if (skipBtn) {
      skipBtn.hidden = false;
      skipBtn.addEventListener("click", onSkip);
    }
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") onSkip(e);
      },
      { once: true }
    );
  };

  const pourLine = (line) => {
    const row = document.createElement("div");
    row.className = "boot-intro__line";
    row.style.willChange = "opacity, transform";

    if (line.kind === "prompt") {
      const tag = document.createElement("span");
      tag.className = "boot-intro__tag boot-intro__tag--cyan";
      tag.textContent = line.text;
      row.appendChild(tag);
    } else {
      const tag = document.createElement("span");
      tag.className = `boot-intro__tag boot-intro__tag--${line.color}`;
      tag.textContent = line.label;
      const text = document.createElement("span");
      text.className = "boot-intro__text";
      text.textContent = ` ${line.text}`;
      row.append(tag, text);
      if (line.check) {
        const ok = document.createElement("span");
        ok.className = "boot-intro__ok boot-intro__ok--green";
        ok.textContent = "✓";
        row.appendChild(ok);
        requestAnimationFrame(() => stampOk(ok));
      }
    }

    term.appendChild(row);
    requestAnimationFrame(() => row.classList.add("is-in"));
    placeCaret(row);
    scheduleScrollSync();
    return row;
  };

  const runSequence = async () => {
    if (!term) {
      destroyOverlay();
      return;
    }
    if (reduceMotion) {
      destroyOverlay();
      return;
    }

    term.replaceChildren();
    termOffsetY = 0;
    term.style.transform = "translate3d(0,0,0)";
    setBarVisual(0);
    bindSkip();

    const progressDone = startProgressTween(TOTAL_MS);

    /* Soft pour — full line fade/slide, classic premium pacing */
    for (let i = 0; i < STREAM.length; i++) {
      if (completed) return;
      pourLine(STREAM[i]);
      await sleep(LINE_STAGGER);
    }

    if (completed) return;

    /* Short final type — classic cursor finish */
    const row = document.createElement("div");
    row.className = "boot-intro__line is-in";
    const prompt = document.createElement("span");
    prompt.className = "boot-intro__tag boot-intro__tag--cyan";
    prompt.textContent = "$ ";
    const typed = document.createElement("span");
    typed.className = "boot-intro__text";
    row.append(prompt, typed);
    term.appendChild(row);
    placeCaret(row);
    scheduleScrollSync();
    await typeInto(typed, FINAL_TEXT);
    if (completed) return;

    await progressDone;
    setBarVisual(100);
    await sleep(HOLD_MS);
    if (!completed) destroyOverlay();
  };

  failsafeTimer = setTimeout(() => {
    if (!completed) destroyOverlay();
  }, FAILSAFE_MS);

  runSequence().catch(() => destroyOverlay());
})();
