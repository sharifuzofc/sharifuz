"use strict";

/**
 * Hero discipline switcher — equal-width CSS grid + translateX indicator.
 * No getBoundingClientRect, ResizeObserver, fonts.ready, or resize measuring.
 */
(function () {
  const root = document.querySelector("[data-hero-switcher]");
  if (!root) return;

  const track = root.querySelector(".hero-switcher-track");
  const pill = root.querySelector("[data-switcher-pill]");
  const segs = [...root.querySelectorAll(".hero-switcher-seg")];
  const lines = [...root.querySelectorAll(".hero-tagline-line")];
  const heroEl = document.getElementById("home") || root.closest(".hero");
  if (!track || !pill || !segs.length) return;

  const ORDER = ["web", "sqa", "design", "video"];
  const AUTO_MS = 4000;
  const CLICK_PAUSE_MS = 8000;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let active = reduceMotion ? "sqa" : "web";
  let autoTimer = 0;
  let resumeTimer = 0;
  let pausedUntil = 0;
  let inView = true;
  let tabActive = !document.hidden;

  function announce(id) {
    try {
      window.dispatchEvent(
        new CustomEvent("hero:discipline", { detail: { id } })
      );
    } catch (_) {
      /* ignore */
    }
    if (typeof window.__hero3dSetDiscipline === "function") {
      window.__hero3dSetDiscipline(id);
    }
  }

  function setActive(id, { fromClick = false } = {}) {
    if (!ORDER.includes(id)) return;
    active = id;
    const index = ORDER.indexOf(id);

    track.dataset.active = id;
    track.style.setProperty("--active-index", String(index));
    pill.dataset.discipline = id;

    segs.forEach((btn) => {
      const on = btn.dataset.discipline === id;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });

    lines.forEach((line) => {
      const on = line.dataset.tagline === id;
      line.classList.toggle("is-active", on);
      line.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) line.removeAttribute("hidden");
      else line.setAttribute("hidden", "");
    });

    announce(id);

    if (fromClick) {
      pausedUntil = Date.now() + CLICK_PAUSE_MS;
      clearTimeout(resumeTimer);
      stopAuto();
      resumeTimer = window.setTimeout(() => {
        pausedUntil = 0;
        startAuto();
      }, CLICK_PAUSE_MS);
    }
  }

  function nextId() {
    const i = ORDER.indexOf(active);
    return ORDER[(i + 1) % ORDER.length];
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = 0;
    }
  }

  function startAuto() {
    stopAuto();
    if (reduceMotion) return;
    if (!inView || !tabActive) return;
    if (Date.now() < pausedUntil) return;
    autoTimer = window.setInterval(() => {
      if (!inView || !tabActive || Date.now() < pausedUntil) return;
      setActive(nextId());
    }, AUTO_MS);
  }

  let pointerArmedUntil = 0;

  segs.forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      const id = btn.dataset.discipline;
      if (!id) return;
      pointerArmedUntil = Date.now() + 450;
      if (id !== active) {
        setActive(id, { fromClick: true });
      }
      btn.focus({ preventScroll: true });
    });

    btn.addEventListener("click", (e) => {
      if (Date.now() < pointerArmedUntil) {
        e.preventDefault();
        return;
      }
      const id = btn.dataset.discipline;
      if (!id || id === active) return;
      setActive(id, { fromClick: true });
      btn.focus({ preventScroll: true });
    });

    btn.addEventListener("keydown", (e) => {
      const i = ORDER.indexOf(btn.dataset.discipline);
      if (i < 0) return;
      let next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        next = (i + 1) % ORDER.length;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        next = (i - 1 + ORDER.length) % ORDER.length;
      } else if (e.key === "Home") {
        next = 0;
      } else if (e.key === "End") {
        next = ORDER.length - 1;
      } else {
        return;
      }
      e.preventDefault();
      const target = segs.find((s) => s.dataset.discipline === ORDER[next]);
      if (!target) return;
      setActive(ORDER[next], { fromClick: true });
      target.focus({ preventScroll: true });
    });
  });

  document.addEventListener("visibilitychange", () => {
    tabActive = !document.hidden;
    if (tabActive) startAuto();
    else stopAuto();
  });

  if (heroEl && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) startAuto();
        else stopAuto();
      },
      { threshold: 0.2 }
    );
    io.observe(heroEl);
  }

  setActive(active);
  startAuto();
})();
