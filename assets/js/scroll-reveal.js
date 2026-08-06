"use strict";

/**
 * Site-wide scroll reveal (blur + fade + rise).
 * Vanilla stand-in for a shared IntersectionObserver hook:
 * one observer, once-only, staggered cards, reduced-motion safe.
 *
 * Hero / above-the-fold is never wrapped.
 */
(function initScrollReveal() {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STAGGER_MS = 120;
  const STAGGER_CAP_MS = 480;
  const OBSERVER_OPTS = {
    threshold: 0.12,
    rootMargin: "0px 0px -8% 0px",
  };

  /**
   * @param {Element} el
   * @param {number} delay
   * @param {"up" | "none"} [direction]
   * @param {boolean} [isTitle]
   */
  function prepare(el, delay, direction = "up", isTitle = false) {
    if (!(el instanceof HTMLElement)) return;
    if (el.closest(".hero") || el.closest("[data-nav]")) return;
    if (el.classList.contains("sz-reveal")) return;

    el.classList.add("sz-reveal");
    if (direction === "none") el.classList.add("sz-reveal--none");
    if (isTitle) el.classList.add("sz-reveal--title");
    el.style.setProperty("--sz-reveal-delay", `${Math.max(0, delay)}ms`);

    if (reduceMotion) {
      el.classList.add("is-in", "in", "is-visible");
      el.classList.remove("is-pending");
      return;
    }

    /* Instant hide (no transition) so we don't fade content out on load */
    el.classList.add("is-pending", "sz-reveal--boot");
  }

  /**
   * @param {Element} el
   */
  function show(el) {
    if (!(el instanceof HTMLElement)) return;
    el.classList.remove("sz-reveal--boot");

    if (
      el.classList.contains("is-in") ||
      el.classList.contains("in") ||
      el.classList.contains("is-visible")
    ) {
      el.classList.remove("is-pending");
      el.style.willChange = "auto";
      return;
    }

    el.classList.add("is-in", "in", "is-visible");
    el.classList.remove("is-pending");

    const delay = parseFloat(el.style.getPropertyValue("--sz-reveal-delay")) || 0;
    const clearWillChange = () => {
      el.style.willChange = "auto";
      el.removeEventListener("transitionend", onEnd);
    };
    const onEnd = (e) => {
      if (!(e instanceof TransitionEvent)) return;
      if (e.target !== el) return;
      if (
        e.propertyName !== "opacity" &&
        e.propertyName !== "filter" &&
        e.propertyName !== "transform"
      ) {
        return;
      }
      clearWillChange();
    };
    el.addEventListener("transitionend", onEnd);
    window.setTimeout(clearWillChange, 1200 + delay);
  }

  /**
   * @param {Element[]} els
   * @param {{ direction?: "up" | "none", title?: boolean, stagger?: boolean }} [opts]
   */
  function prepareGroup(els, opts = {}) {
    const stagger = opts.stagger !== false && els.length > 1;
    els.forEach((el, i) => {
      const delay = stagger ? Math.min(i * STAGGER_MS, STAGGER_CAP_MS) : 0;
      prepare(el, delay, opts.direction || "up", !!opts.title);
    });
  }

  function collect() {
    prepareGroup(
      [
        ...document.querySelectorAll(
          "#services .section-head, #work .work-head, #process .section-head, #about .section-head, #contact .contact-intro, #footer .footer-left"
        ),
      ],
      { stagger: false, title: true }
    );

    prepareGroup([...document.querySelectorAll("#services .svc-card")], {
      stagger: true,
    });

    prepareGroup(
      [
        ...document.querySelectorAll(
          "#work .flagship, #about .about-card, #about .featured-strip, #contact .contact-card, #process .process-cta, #process .engage-heading"
        ),
      ],
      { stagger: false }
    );

    prepareGroup([...document.querySelectorAll("#process .process-step")], {
      stagger: true,
    });
    prepareGroup([...document.querySelectorAll("#process .proof-chip")], {
      stagger: true,
    });
    prepareGroup([...document.querySelectorAll("#process .engage-card")], {
      stagger: true,
    });

    prepareGroup(
      [...document.querySelectorAll("#contact .contact-block, #contact .contact-chips")],
      { stagger: true }
    );

    prepareGroup(
      [
        ...document.querySelectorAll(
          "#footer .footer-cols--nav > *, #footer .footer-connect-col"
        ),
      ],
      { stagger: true }
    );

    prepareGroup(
      [...document.querySelectorAll(".reveal, .reveal-card, .reveal-title")].filter(
        (el) => !el.classList.contains("sz-reveal") && !el.closest(".hero")
      ),
      { stagger: false }
    );
  }

  collect();

  /** @type {HTMLElement[]} */
  const targets = [...document.querySelectorAll(".sz-reveal.is-pending")];

  if (reduceMotion) return;

  /* Enable transitions after the instant-hide paint */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      targets.forEach((el) => el.classList.remove("sz-reveal--boot"));
    });
  });

  if (typeof IntersectionObserver !== "function") {
    targets.forEach(show);
    return;
  }

  const io = new IntersectionObserver((entries) => {
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry.isIntersecting) continue;
      show(entry.target);
      io.unobserve(entry.target);
    }
  }, OBSERVER_OPTS);

  targets.forEach((el) => io.observe(el));

  /* Catch anything already in the viewport */
  const revealInView = () => {
    targets.forEach((el) => {
      if (!el.classList.contains("is-pending")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 40 && r.top < innerHeight - 40) {
        show(el);
        io.unobserve(el);
      }
    });
  };
  requestAnimationFrame(revealInView);
  window.setTimeout(revealInView, 100);
  window.setTimeout(revealInView, 500);

  /* Safety net — never leave content permanently blurred */
  window.setTimeout(() => {
    document.querySelectorAll(".sz-reveal.is-pending").forEach((el) => {
      show(el);
      try {
        io.unobserve(el);
      } catch {
        /* ignore */
      }
    });
  }, 12000);

  window.__szRevealShow = show;
})();
