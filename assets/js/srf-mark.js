"use strict";

/**
 * Living SRF command-prompt mark - scramble / design wash.
 * Hang wire + sway live in CSS (transform-origin at the attachment point).
 * Looks like:  $ SRF — always fully visible.
 */
(function initSrfMark() {
  const root = document.querySelector("[data-srf-mark]");
  if (!root) return;

  const chip = root.querySelector("[data-srf-chip]");
  const lettersEl = root.querySelector("[data-srf-letters]");
  const caretEl = root.querySelector("[data-srf-caret]");
  if (!chip || !lettersEl || !caretEl) return;

  const LETTERS = ["S", "R", "F"];
  const WORD = "SRF";
  const SCRAMBLE = "01<>/#*+x";
  const PHASE_MS = 5200;
  const REST_MS = 1600;
  const CHAR_MS = 70;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  let tabVisible = document.visibilityState === "visible";
  let headerVisible = true;
  let hovering = false;
  let running = false;
  let gen = 0;
  let timer = 0;
  /** @type {Animation[]} */
  let activeAnims = [];

  const sleep = (ms) =>
    new Promise((resolve) => {
      clearTimeout(timer);
      timer = setTimeout(resolve, ms);
    });

  const cancelActive = () => {
    clearTimeout(timer);
    activeAnims.forEach((a) => {
      try {
        a.cancel();
      } catch (_) {
        /* noop */
      }
    });
    activeAnims = [];
  };

  const animateEl = (el, keyframes, options) => {
    const anim = el.animate(keyframes, options);
    activeAnims.push(anim);
    return anim.finished.catch(() => {});
  };

  const setLetters = (text) => {
    lettersEl.textContent = text;
  };

  const showCaret = (on) => {
    caretEl.hidden = !on;
  };

  const resetText = () => {
    showCaret(false);
    lettersEl.classList.remove("is-gradient", "is-scramble");
    lettersEl.style.backgroundPosition = "";
    setLetters(WORD);
  };

  const canRunPhases = () =>
    tabVisible && headerVisible && !hovering && !reduceMotion;

  /** Phase A - coding: scramble in place (always 3 glyphs — never empty / "$" alone) */
  const phaseCode = async (token) => {
    const start = performance.now();
    showCaret(true);
    lettersEl.classList.remove("is-gradient");
    setLetters(WORD);

    lettersEl.classList.add("is-scramble");
    for (let n = 0; n < 8; n++) {
      if (token !== gen || !canRunPhases()) return;
      let noise = "";
      for (let k = 0; k < LETTERS.length; k++) {
        noise += SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
      }
      setLetters(noise);
      await sleep(CHAR_MS);
    }
    lettersEl.classList.remove("is-scramble");

    showCaret(false);
    setLetters(WORD);
    const remain = Math.max(0, PHASE_MS - (performance.now() - start));
    if (token === gen && canRunPhases()) await sleep(remain);
  };

  /** Phase B - graphics/design: gradient wash + letter 3D flip */
  const phaseDesign = async (token) => {
    if (token !== gen || !canRunPhases()) return;
    showCaret(false);
    lettersEl.classList.add("is-gradient");

    await Promise.all([
      animateEl(
        lettersEl,
        [
          { backgroundPosition: "100% 50%", transform: "rotateX(0deg)" },
          { backgroundPosition: "0% 50%", transform: "rotateX(0deg)" },
        ],
        {
          duration: 1100,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      ),
      animateEl(
        chip,
        [
          { filter: "brightness(1)", offset: 0 },
          { filter: "brightness(1.15)", offset: 0.45 },
          { filter: "brightness(1)", offset: 1 },
        ],
        { duration: 1100, easing: "ease-in-out" }
      ),
    ]);

    if (token !== gen) return;

    /* Flip each letter in 3D — single DOM swap so "SRF" never blanks a frame */
    const chars = WORD.split("");
    const spans = chars.map((ch, i) => {
      const s = document.createElement("span");
      s.className = "srf-mark__ch";
      s.textContent = ch;
      s.style.setProperty("--i", String(i));
      return s;
    });
    lettersEl.replaceChildren(...spans);
    lettersEl.classList.add("is-gradient");

    await Promise.all(
      spans.map((s, i) =>
        animateEl(
          s,
          [
            { transform: "rotateY(-85deg) translateZ(-8px)", opacity: 0.35 },
            { transform: "rotateY(0deg) translateZ(0)", opacity: 1 },
          ],
          {
            duration: 420,
            delay: i * 90,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards",
          }
        )
      )
    );

    if (token !== gen) return;
    lettersEl.classList.remove("is-gradient");
    lettersEl.replaceChildren();
    setLetters(WORD);
    lettersEl.style.backgroundPosition = "";

    const remain = Math.max(0, PHASE_MS - 2000);
    if (token === gen && canRunPhases()) await sleep(remain);
  };

  const loop = async () => {
    if (running) return;
    running = true;
    const token = ++gen;

    while (token === gen) {
      if (!canRunPhases()) {
        resetText();
        await sleep(220);
        continue;
      }

      await phaseCode(token);
      if (token !== gen) break;
      if (canRunPhases()) await sleep(REST_MS);

      if (token !== gen) break;
      if (!canRunPhases()) continue;

      await phaseDesign(token);
      if (token !== gen) break;
      if (canRunPhases()) await sleep(REST_MS);
    }

    running = false;
  };

  const syncLifecycle = () => {
    if (canRunPhases()) {
      if (!running) loop();
    } else {
      cancelActive();
      gen += 1;
      running = false;
      resetText();
    }
  };

  /* Never set inline transform — CSS owns hang + sway */
  chip.style.transform = "";

  if (finePointer && !reduceMotion) {
    root.addEventListener("mouseenter", () => {
      hovering = true;
      root.classList.add("is-hover");
      cancelActive();
      gen += 1;
      running = false;
      resetText();
      showCaret(true);
    });

    root.addEventListener("mouseleave", () => {
      hovering = false;
      root.classList.remove("is-hover");
      showCaret(false);
      if (canRunPhases() && !running) loop();
    });
  }

  document.addEventListener("visibilitychange", () => {
    tabVisible = document.visibilityState === "visible";
    syncLifecycle();
  });

  const header = root.closest(".nav") || root;
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      ([entry]) => {
        headerVisible = entry.isIntersecting && entry.intersectionRatio > 0;
        syncLifecycle();
      },
      { threshold: 0.01 }
    );
    io.observe(header);
  }

  if (reduceMotion) {
    resetText();
    return;
  }

  syncLifecycle();
})();
