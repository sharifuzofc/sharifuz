/**
 * Project detail modal (lightbox) for the Work section.
 * Vanilla equivalent of <ProjectModal /> + useProjectModal -
 * portal into document.body, URL sync, focus trap, scroll lock.
 */
import { PROJECTS, getProject } from "../../src/data/projects.js";

const PARAM = "project";
const REDUCE = matchMedia("(prefers-reduced-motion: reduce)");

/** @type {ReturnType<typeof createProjectModalApi> | null} */
let api = null;

/** Module-scoped — anchor/smooth-scroll handlers must bail while true */
let isClosingModal = false;

/** Browser must not fight our manual scroll restore on popstate */
try {
  if (history.scrollRestoration) history.scrollRestoration = "manual";
} catch {
  /* unsupported */
}

/**
 * True while the project modal is mid-close (URL + scroll restore).
 * Used by in-page anchor handlers to avoid jump-to-hash.
 */
export function isProjectModalClosing() {
  return isClosingModal;
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugFromHref(href) {
  if (!href) return null;
  try {
    const u = new URL(href, location.origin);
    const m = u.pathname.match(/\/work\/([^/]+?)(?:\.html)?\/?$/i);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

function activeFilter() {
  return document.querySelector("[data-filter-bar] .f-btn.active")?.dataset.filter || "all";
}

/** Filtered project order (featured first when matching) for prev/next */
function filteredSlugs() {
  const filter = activeFilter();
  const out = [];
  const seen = new Set();

  const push = (slug) => {
    if (!slug || seen.has(slug) || !getProject(slug)) return;
    seen.add(slug);
    out.push(slug);
  };

  /* Featured Finance - include when filter is all or web */
  if (filter === "all" || filter === "web") push("finance");

  document.querySelectorAll("[data-projects] .proj").forEach((li) => {
    if (li.classList.contains("is-filtered")) return;
    const cat = li.dataset.cat || "";
    if (filter !== "all" && cat !== filter) return;
    const trigger =
      li.querySelector("[data-project-slug]") || li.querySelector(".proj-card");
    const slug =
      trigger?.dataset.projectSlug || slugFromHref(trigger?.getAttribute("href"));
    push(slug);
  });

  /* Fallback: all projects if DOM empty */
  if (!out.length) return PROJECTS.map((p) => p.slug);
  return out;
}

function focusableIn(root) {
  return [
    ...root.querySelectorAll(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
    ),
  ].filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
}

function createProjectModalApi() {
  /** @type {string | null} */
  let activeSlug = null;
  /** @type {HTMLElement | null} */
  let lastFocus = null;
  /** @type {HTMLElement | null} */
  let root = null;
  /** Captured at open — module-scoped ref, not lost across re-renders */
  let scrollY = 0;
  let padRight = 0;
  let closing = false;
  /** true when open() used history.pushState (user click) */
  let openedViaPush = false;
  /** true when modal opened from ?project= on first paint */
  let openedFromDirectUrl = false;
  /** @type {EventTarget | null} */
  let pointerDownTarget = null;

  const state = {
    get activeProject() {
      return activeSlug ? getProject(activeSlug) : null;
    },
  };

  function lockScroll() {
    scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    padRight = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    if (padRight) document.body.style.paddingRight = `${padRight}px`;
    document.documentElement.classList.add("project-modal-open");
  }

  /** Instant restore — global `scroll-behavior: smooth` must not animate this */
  function scrollToY(y) {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    try {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, y);
    }
    /* Double-apply next frame in case a late layout pass nudged scroll */
    requestAnimationFrame(() => {
      try {
        window.scrollTo({ top: y, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, y);
      }
      html.style.scrollBehavior = prev;
    });
  }

  function unlockScroll() {
    const y = scrollY;
    const landOnWork = openedFromDirectUrl;
    openedFromDirectUrl = false;

    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    document.body.style.paddingRight = "";
    document.documentElement.classList.remove("project-modal-open");

    if (landOnWork) {
      const work = document.getElementById("work");
      if (work) {
        const top =
          work.getBoundingClientRect().top +
          (window.scrollY || document.documentElement.scrollTop || 0);
        scrollToY(Math.max(0, top));
        return;
      }
    }
    scrollToY(y);
  }

  function setBackgroundHidden(hidden) {
    /* Never aria-hide document.body - the custom cursor portal lives there */
    const targets = [
      document.querySelector("header"),
      document.querySelector("main"),
      document.querySelector("footer"),
    ].filter(Boolean);

    targets.forEach((el) => {
      if (hidden) el.setAttribute("aria-hidden", "true");
      else el.removeAttribute("aria-hidden");
    });
  }

  function cloneMockup(project) {
    /** Prefer the matching card/flagship poster already on the page */
    let poster = null;
    if (project.slug === "finance") {
      poster = document.querySelector("[data-flagship] .dash-poster");
    } else {
      const card =
        document.querySelector(`.proj-card[data-project-slug="${project.slug}"]`) ||
        document.querySelector(`a.proj-card[href*="/work/${project.slug}"]`);
      poster = card?.querySelector(".dash-poster") || null;
    }

    if (poster) {
      const clone = poster.cloneNode(true);
      if (clone instanceof HTMLElement) clone.removeAttribute("aria-hidden");
      return { html: clone.outerHTML, fromDom: true };
    }

    const src = project.mockup.src || project.images[0];
    if (src) {
      return {
        html: `<img class="pm-mockup-img" src="${esc(src)}" alt="" loading="lazy" decoding="async" width="720" height="440" />`,
        fromDom: false,
      };
    }

    return {
      html: `<div class="pm-mockup-placeholder" aria-hidden="true"><span>${esc(project.slug)}</span></div>`,
      fromDom: false,
    };
  }

  function render(project) {
    const titleId = `pm-title-${project.slug}`;
    const descId = `pm-desc-${project.slug}`;
    const mock = cloneMockup(project);
    const metrics = project.metrics
      .map(
        (m) =>
          `<li class="pm-metric"><span class="pm-metric-value">${esc(m.value)}</span><span class="pm-metric-label mono">${esc(m.label)}</span></li>`
      )
      .join("");
    const did = project.whatIDid
      .map((item) => `<li>${esc(item)}</li>`)
      .join("");
    const chips = project.techStack
      .map((t) => `<li class="cs-chip text-chip">${esc(t)}</li>`)
      .join("");

    const live = project.liveUrl
      ? `<a class="btn-primary pm-action" href="${esc(project.liveUrl)}" target="_blank" rel="noopener noreferrer">View live <span aria-hidden="true">↗</span></a>`
      : "";
    const repo = project.repoUrl
      ? `<a class="btn-secondary pm-action" href="${esc(project.repoUrl)}" target="_blank" rel="noopener noreferrer">View repo <span aria-hidden="true">↗</span></a>`
      : "";

    return `
      <div class="pm-backdrop" data-pm-backdrop></div>
      <button type="button" class="pm-nav pm-nav--prev liquid-glass liquid-glass--cyan" data-pm-prev aria-label="Previous project">
        <span class="lg-shine" aria-hidden="true"></span>
        <span class="pm-nav-ico" aria-hidden="true">←</span>
      </button>
      <button type="button" class="pm-nav pm-nav--next liquid-glass liquid-glass--cyan" data-pm-next aria-label="Next project">
        <span class="lg-shine" aria-hidden="true"></span>
        <span class="pm-nav-ico" aria-hidden="true">→</span>
      </button>
      <div
        class="pm-panel liquid-glass liquid-glass--card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="${titleId}"
        aria-describedby="${descId}"
        tabindex="-1"
        data-pm-panel
      >
        <button type="button" class="pm-close liquid-glass liquid-glass--cyan" data-pm-close aria-label="Close project details">
          <span class="lg-shine" aria-hidden="true"></span>
          <span class="pm-close-ico" aria-hidden="true">×</span>
        </button>
        <div class="pm-layout">
          <div class="pm-visual" data-pm-visual>
            <div class="pm-visual-frame">
              ${mock.html}
            </div>
          </div>
          <div class="pm-body" data-pm-body>
            <div class="pm-body-inner">
              <span class="proj-badge ${esc(project.badgeClass)} mono pm-badge">${esc(project.category)}</span>
              <h2 class="pm-title" id="${titleId}">${esc(project.title)}</h2>
              <p class="pm-tagline mono" id="${descId}">${esc(project.tagline)}</p>
              <p class="pm-meta mono"><span>${esc(project.role)}</span><span aria-hidden="true"> · </span><span>${esc(project.year)}</span><span aria-hidden="true"> · </span><span>${esc(project.type)}</span></p>

              <div class="pm-visual pm-visual--mobile" aria-hidden="true">
                <div class="pm-visual-frame">${mock.html}</div>
              </div>

              <h3 class="pm-h">Overview</h3>
              <p class="pm-copy text-body">${esc(project.description)}</p>
              <p class="pm-copy text-body">${esc(project.longDescription)}</p>

              <h3 class="pm-h">What I did</h3>
              <ul class="pm-list">${did}</ul>

              ${
                metrics
                  ? `<h3 class="pm-h">Metrics</h3><ul class="pm-metrics" aria-label="Project metrics">${metrics}</ul>`
                  : ""
              }

              <h3 class="pm-h">Tech stack</h3>
              <ul class="pm-chips" aria-label="Tools">${chips}</ul>

              <div class="pm-actions">
                ${live}
                ${repo}
                <a class="btn-secondary pm-action" href="#contact" data-pm-contact>Start a project</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function mount(project) {
    unmount(false);
    root = document.createElement("div");
    root.className = "pm-root";
    root.dataset.pmRoot = "";
    root.innerHTML = render(project);
    document.body.appendChild(root);

    const panel = root.querySelector("[data-pm-panel]");
    const backdrop = root.querySelector("[data-pm-backdrop]");

    requestAnimationFrame(() => {
      root.classList.add("is-open");
      if (REDUCE.matches) root.classList.add("is-reduced");
    });

    root.addEventListener("click", onClick);
    root.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeydown);
    panel?.focus({ preventScroll: true });
  }

  function unmount(animate) {
    if (!root) return;
    const el = root;
    root = null;
    document.removeEventListener("keydown", onKeydown);
    el.removeEventListener("click", onClick);
    el.removeEventListener("mousedown", onPointerDown);

    const done = () => {
      el.remove();
    };

    if (!animate || REDUCE.matches) {
      done();
      return;
    }
    el.classList.remove("is-open");
    el.classList.add("is-closing");
    window.setTimeout(done, 170);
  }

  function onPointerDown(e) {
    pointerDownTarget = e.target;
  }

  function onClick(e) {
    const t = e.target;
    if (!(t instanceof Element)) return;

    if (t.closest("[data-pm-close]")) {
      e.preventDefault();
      close();
      return;
    }
    if (t.closest("[data-pm-prev]")) {
      e.preventDefault();
      prev();
      return;
    }
    if (t.closest("[data-pm-next]")) {
      e.preventDefault();
      next();
      return;
    }
    if (t.closest("[data-pm-contact]")) {
      close({ skipHistory: false, after: () => {
        /* let hash navigation proceed after close restore */
      } });
      return;
    }
    if (t.closest("[data-pm-backdrop]")) {
      /* Only close if the gesture started on the backdrop */
      if (pointerDownTarget instanceof Element && pointerDownTarget.closest("[data-pm-backdrop]")) {
        close();
      }
      return;
    }
  }

  function onKeydown(e) {
    if (!root || !activeSlug) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
      return;
    }
    if (e.key === "Tab") {
      const panel = root.querySelector("[data-pm-panel]");
      if (!panel) return;
      const nodes = focusableIn(panel);
      if (!nodes.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function syncUrl(slug, { replace = false } = {}) {
    const url = new URL(location.href);
    if (slug) url.searchParams.set(PARAM, slug);
    else url.searchParams.delete(PARAM);
    const next = url.pathname + url.search + url.hash;
    if (replace) history.replaceState({ projectModal: slug || null }, "", next);
    else {
      history.pushState({ projectModal: slug || null }, "", next);
      openedViaPush = true;
    }
  }

  /** Strip ?project= without touching an unrelated hash (and without back()) */
  function replaceUrlClearProject() {
    const url = new URL(location.href);
    if (!url.searchParams.has(PARAM)) return;
    url.searchParams.delete(PARAM);
    /* Direct-load close: pathname only — never leave the site via back() */
    const next = openedFromDirectUrl
      ? url.pathname + (url.search || "")
      : url.pathname + url.search + url.hash;
    history.replaceState({ projectModal: null }, "", next);
  }

  function open(slug, { fromPop = false, fromLoad = false } = {}) {
    const project = getProject(slug);
    if (!project) return;

    if (activeSlug === slug && root) return;

    const alreadyOpen = !!activeSlug;
    if (!alreadyOpen) {
      /* Prefer the click trigger captured in onTriggerClick; else activeElement */
      if (!(lastFocus instanceof HTMLElement) || !document.contains(lastFocus)) {
        lastFocus =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
      }
      if (fromLoad) openedFromDirectUrl = true;
      lockScroll();
      setBackgroundHidden(true);
    }

    activeSlug = slug;
    mount(project);

    if (fromPop) return;
    if (fromLoad || alreadyOpen) syncUrl(slug, { replace: true });
    else syncUrl(slug);
  }

  function teardown(focusBack) {
    if (!root && !activeSlug) {
      closing = false;
      isClosingModal = false;
      return;
    }
    activeSlug = null;
    unmount(true);
    unlockScroll();
    setBackgroundHidden(false);
    pointerDownTarget = null;

    const focusEl =
      focusBack instanceof HTMLElement && document.contains(focusBack)
        ? focusBack
        : null;

    window.setTimeout(() => {
      closing = false;
      /* Skip focus entirely if trigger is gone — never focus <body>/html */
      if (
        focusEl &&
        document.contains(focusEl) &&
        focusEl !== document.body &&
        focusEl !== document.documentElement &&
        typeof focusEl.focus === "function"
      ) {
        focusEl.focus({ preventScroll: true });
      }
      requestAnimationFrame(() => {
        isClosingModal = false;
      });
    }, REDUCE.matches ? 0 : 170);
  }

  function close({ fromPop = false } = {}) {
    if (!activeSlug || closing) return;
    closing = true;
    isClosingModal = true;
    const focusBack = lastFocus;

    /*
     * Click-opened (we pushed): history.back() is safe — popstate tears down.
     * Direct URL / replace-only: never back() — visitor would leave the site.
     */
    if (
      !fromPop &&
      openedViaPush &&
      !openedFromDirectUrl &&
      new URL(location.href).searchParams.has(PARAM)
    ) {
      openedViaPush = false;
      history.back();
      /* Fallback if popstate is swallowed */
      window.setTimeout(() => {
        if (!document.querySelector("[data-pm-root]")) return;
        replaceUrlClearProject();
        teardown(focusBack);
      }, 120);
      return;
    }

    if (!fromPop) {
      openedViaPush = false;
      replaceUrlClearProject();
    }

    teardown(focusBack);
  }

  function next() {
    const list = filteredSlugs();
    if (!activeSlug || list.length < 2) return;
    const i = list.indexOf(activeSlug);
    const slug = list[(i + 1) % list.length];
    open(slug);
  }

  function prev() {
    const list = filteredSlugs();
    if (!activeSlug || list.length < 2) return;
    const i = list.indexOf(activeSlug);
    const slug = list[(i - 1 + list.length) % list.length];
    open(slug);
  }

  function onPopState() {
    const slug = new URL(location.href).searchParams.get(PARAM);
    if (slug && getProject(slug)) {
      if (activeSlug !== slug) open(slug, { fromPop: true });
      return;
    }
    if (activeSlug || closing) {
      const focusBack = lastFocus;
      if (!closing) {
        closing = true;
        isClosingModal = true;
      }
      openedViaPush = false;
      teardown(focusBack);
    }
  }

  function onTriggerClick(e) {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest("[data-pm-root]")) return;
    /* While closing, block in-page hash jumps that fight scroll restore */
    if (isClosingModal) {
      const hashLink = t.closest('a[href^="#"]');
      if (hashLink) {
        e.preventDefault();
        return;
      }
    }

    const openBtn = t.closest("[data-project-open]");
    const flagship = t.closest("[data-flagship]");
    const card = t.closest(".proj-card");
    let slug = null;
    /** @type {HTMLElement | null} */
    let trigger = null;

    if (openBtn instanceof HTMLElement) {
      slug =
        openBtn.dataset.projectOpen ||
        openBtn.dataset.projectSlug ||
        slugFromHref(openBtn.getAttribute("href"));
      trigger = openBtn;
    } else if (flagship instanceof HTMLElement) {
      const cta = flagship.querySelector(".flagship-cta");
      slug =
        flagship.dataset.projectSlug ||
        (cta instanceof HTMLElement ? cta.dataset.projectSlug : null) ||
        slugFromHref(cta?.getAttribute("href")) ||
        "finance";
      trigger = t.closest(".flagship-cta") instanceof HTMLElement
        ? t.closest(".flagship-cta")
        : flagship;
    } else if (card instanceof HTMLAnchorElement) {
      slug = card.dataset.projectSlug || slugFromHref(card.getAttribute("href"));
      trigger = card;
    }

    if (!slug || !getProject(slug)) return;
    e.preventDefault();
    lastFocus = trigger;
    open(slug);
  }

  function bindTriggers() {
    document.addEventListener("click", onTriggerClick);

    /* Suppress hash-anchor smooth scroll while modal close restores scrollY */
    document.addEventListener(
      "click",
      (e) => {
        if (!isClosingModal) return;
        const t = e.target;
        if (!(t instanceof Element)) return;
        const a = t.closest('a[href^="#"]');
        if (a) e.preventDefault();
      },
      true
    );

    const flagship = document.querySelector("[data-flagship]");
    if (flagship instanceof HTMLElement) {
      flagship.dataset.projectSlug = flagship.dataset.projectSlug || "finance";
      /* CTA is the keyboard-accessible control; whole card is mouse-clickable */
      const cta = flagship.querySelector(".flagship-cta");
      if (cta instanceof HTMLAnchorElement) {
        cta.dataset.projectSlug = "finance";
        cta.setAttribute("aria-haspopup", "dialog");
      }
    }

    document.querySelectorAll(".proj-card").forEach((a) => {
      if (!(a instanceof HTMLAnchorElement)) return;
      const slug = a.dataset.projectSlug || slugFromHref(a.getAttribute("href"));
      if (slug) a.dataset.projectSlug = slug;
      a.setAttribute("aria-haspopup", "dialog");
    });
  }

  function bootFromUrl() {
    const slug = new URL(location.href).searchParams.get(PARAM);
    if (slug && getProject(slug)) open(slug, { fromLoad: true });
  }

  window.addEventListener("popstate", onPopState);
  bindTriggers();
  bootFromUrl();

  return {
    get activeProject() {
      return state.activeProject;
    },
    open,
    close,
    next,
    prev,
    getProject,
    PROJECTS,
  };
}

/** useProjectModal() - singleton hook-style API */
export function useProjectModal() {
  if (!api) api = createProjectModalApi();
  return api;
}

/* Auto-init on homepage work section */
if (document.querySelector("#work, [data-projects], [data-flagship]")) {
  const modal = useProjectModal();
  window.__projectModal = modal;
}
