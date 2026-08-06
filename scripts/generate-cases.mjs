/**
 * Generates case-study HTML under /work/, plus sitemap.xml, sitemap-images.xml, llms.txt.
 * Run: node scripts/generate-cases.mjs  (also runs before `npm run build`)
 */
import { writeFileSync, mkdirSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { securityMetaHtml } from "./csp.mjs";
import { ACCENT, CASES } from "../src/data/cases.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT = resolve(ROOT, "work");
const PUBLIC = resolve(ROOT, "public");
const SITE = "https://sharifuzofc.github.io";
const PERSON_ID = `${SITE}/#person`;
const THEME = "#071525";
const BUILD_DATE = new Date().toISOString().slice(0, 10);

/**
 * Unique SEO per case - primary keyword, title, description, dedicated OG image path.
 * Never reuse a shared site-wide OG fallback.
 * @type {Record<string, { primary: string, title: string, description: string, ogPath: string, ogAlt: string }>}
 */
const CASE_SEO = {
  finance: {
    primary: "Finance fintech web app case study",
    title: "Finance Fintech Web App Case Study | Sharifuz Zaman",
    description:
      "How Sharifuz Zaman shipped a fintech web app with React, Tailwind, REST APIs, and 90+ Lighthouse - a Dhaka-based developer case study.",
    ogPath: "/assets/images/project-1.jpg",
    ogAlt: "Finance fintech web app dashboard case study by Sharifuz Zaman",
  },
  pulse: {
    primary: "Pulse analytics dashboard case study",
    title: "Pulse Analytics Dashboard Case Study | Sharifuz Zaman",
    description:
      "Real-time analytics dashboard with Chart.js, role-based views, and live REST panels - web app case study by Sharifuz Zaman in Dhaka.",
    ogPath: "/assets/images/project-7.png",
    ogAlt: "Pulse analytics dashboard UI case study by Sharifuz Zaman",
  },
  orizon: {
    primary: "Orizon travel booking UI case study",
    title: "Orizon Travel Platform Case Study | Sharifuz Zaman",
    description:
      "Travel booking UI with live analytics views - React platform case study by freelance web developer Sharifuz Zaman, Dhaka.",
    ogPath: "/assets/images/project-2.png",
    ogAlt: "Orizon travel booking platform UI by Sharifuz Zaman",
  },
  fundo: {
    primary: "Fundo brand identity case study",
    title: "Fundo Brand Identity Case Study | Sharifuz Zaman",
    description:
      "Full brand identity and web visual system for Fundo - logo, color, type, and social kits by graphics designer Sharifuz Zaman.",
    ogPath: "/assets/images/project-3.jpg",
    ogAlt: "Fundo brand identity and web design by Sharifuz Zaman",
  },
  brawlhalla: {
    primary: "Brawlhalla mobile app QA case study",
    title: "Brawlhalla Mobile App QA Case Study | Sharifuz Zaman",
    description:
      "98% pass rate with 120+ Cypress regression cases - mobile app QA case study by SQA engineer Sharifuz Zaman, Bangladesh.",
    ogPath: "/assets/images/project-4.png",
    ogAlt: "Brawlhalla mobile app QA automation case study",
  },
  dsm: {
    primary: "DSM product branding case study",
    title: "DSM Product Branding Case Study | Sharifuz Zaman",
    description:
      "Product brand system and launch kits in Figma - branding case study by graphics designer Sharifuz Zaman from Dhaka.",
    ogPath: "/assets/images/project-5.png",
    ogAlt: "DSM product branding system by Sharifuz Zaman",
  },
  metaspark: {
    primary: "MetaSpark video editing case study",
    title: "MetaSpark Video Visuals Case Study | Sharifuz Zaman",
    description:
      "Motion creatives and campaign visuals in Premiere Pro & After Effects - video editing case study by Sharifuz Zaman.",
    ogPath: "/assets/images/project-6.png",
    ogAlt: "MetaSpark motion and video campaign visuals",
  },
  summary: {
    primary: "Summary SaaS UI case study",
    title: "Summary SaaS App UI Case Study | Sharifuz Zaman",
    description:
      "Performance-first SaaS UI with semantic structure and SEO foundations - web case study by Sharifuz Zaman, Dhaka.",
    ogPath: "/assets/images/project-7.png",
    ogAlt: "Summary SaaS application UI case study",
  },
  taskflow: {
    primary: "TaskFlow API testing case study",
    title: "TaskFlow API Testing Case Study | Sharifuz Zaman",
    description:
      "80+ API flows validated with Postman and JMeter - API QA case study by SQA engineer Sharifuz Zaman, Bangladesh.",
    ogPath: "/assets/images/project-8.jpg",
    ogAlt: "TaskFlow API testing with Postman and JMeter",
  },
  arrival: {
    primary: "Arrival campaign site case study",
    title: "Arrival Campaign Site Case Study | Sharifuz Zaman",
    description:
      "Scroll-driven campaign site with performance guardrails - frontend case study by web developer Sharifuz Zaman.",
    ogPath: "/assets/images/project-9.png",
    ogAlt: "Arrival scroll-driven campaign website case study",
  },
  shoplane: {
    primary: "ShopLane checkout QA case study",
    title: "ShopLane Checkout QA Case Study | Sharifuz Zaman",
    description:
      "96% pass rate on end-to-end checkout smoke across devices - e-commerce QA case study by Sharifuz Zaman.",
    ogPath: "/assets/images/project-8.jpg",
    ogAlt: "ShopLane e-commerce checkout QA case study",
  },
  lumen: {
    primary: "Lumen social brand kit case study",
    title: "Lumen Social Brand Kit Case Study | Sharifuz Zaman",
    description:
      "Social templates and thumbnail system for launch week - brand kit case study by designer Sharifuz Zaman, Dhaka.",
    ogPath: "/assets/images/project-3.jpg",
    ogAlt: "Lumen social media brand kit and thumbnails",
  },
};

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function draftAttr(c) {
  return c.draft ? ' data-draft="true"' : "";
}

function draftClass(c) {
  return c.draft ? " is-draft" : "";
}

function financeSvg() {
  return `<div class="cs-art-svg" aria-hidden="true">
      <svg viewBox="0 0 720 440" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="720" height="440" rx="20" fill="#071525"/>
        <rect x="24" y="24" width="672" height="392" rx="16" fill="rgba(11,31,56,0.92)" stroke="rgba(34,211,238,0.4)"/>
        <rect x="24" y="24" width="672" height="44" rx="16" fill="rgba(34,211,238,0.1)"/>
        <circle cx="52" cy="46" r="6" fill="#f472b6"/><circle cx="74" cy="46" r="6" fill="#fb923c"/><circle cx="96" cy="46" r="6" fill="#34d399"/>
        <text x="128" y="52" fill="#7dd3fc" font-size="14" font-family="monospace">finance.app / dashboard</text>
        <rect x="52" y="96" width="184" height="100" rx="12" fill="rgba(34,211,238,0.08)" stroke="rgba(34,211,238,0.35)"/>
        <text x="72" y="132" fill="#94a3b8" font-size="12" font-family="monospace">BALANCE</text>
        <text x="72" y="168" fill="#e0f2fe" font-size="28" font-family="system-ui,sans-serif" font-weight="700">$24.8k</text>
        <rect x="256" y="96" width="184" height="100" rx="12" fill="rgba(52,211,153,0.08)" stroke="rgba(52,211,153,0.35)"/>
        <text x="276" y="132" fill="#94a3b8" font-size="12" font-family="monospace">GROWTH</text>
        <text x="276" y="168" fill="#bbf7d0" font-size="28" font-family="system-ui,sans-serif" font-weight="700">+12%</text>
        <rect x="460" y="96" width="196" height="100" rx="12" fill="rgba(167,139,250,0.08)" stroke="rgba(167,139,250,0.35)"/>
        <text x="480" y="132" fill="#94a3b8" font-size="12" font-family="monospace">API OK</text>
        <text x="480" y="168" fill="#e9d5ff" font-size="28" font-family="system-ui,sans-serif" font-weight="700">200</text>
        <rect x="52" y="220" width="420" height="160" rx="12" fill="rgba(7,21,37,0.75)" stroke="rgba(34,211,238,0.28)"/>
        <path d="M84 340 L136 300 L188 312 L240 268 L292 284 L344 248 L396 264" stroke="#22d3ee" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="396" cy="264" r="6" fill="#22d3ee"/>
        <rect x="496" y="220" width="160" height="160" rx="12" fill="rgba(7,21,37,0.75)" stroke="rgba(34,211,238,0.28)"/>
        <rect x="528" y="320" width="18" height="36" rx="3" fill="rgba(34,211,238,0.5)"/>
        <rect x="556" y="292" width="18" height="64" rx="3" fill="rgba(34,211,238,0.75)"/>
        <rect x="584" y="268" width="18" height="88" rx="3" fill="#22d3ee"/>
        <rect x="612" y="284" width="18" height="72" rx="3" fill="rgba(125,211,252,0.7)"/>
      </svg>
    </div>`;
}

function pulseSvg() {
  return `<div class="cs-art-svg" aria-hidden="true">
      <svg viewBox="0 0 720 440" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="720" height="440" rx="20" fill="#071525"/>
        <rect x="24" y="24" width="672" height="392" rx="16" fill="rgba(11,31,56,0.92)" stroke="rgba(34,211,238,0.35)"/>
        <rect x="24" y="24" width="672" height="44" rx="16" fill="rgba(129,140,248,0.12)"/>
        <circle cx="52" cy="46" r="6" fill="#f472b6"/><circle cx="74" cy="46" r="6" fill="#fb923c"/><circle cx="96" cy="46" r="6" fill="#34d399"/>
        <text x="128" y="52" fill="#c4b5fd" font-size="14" font-family="monospace">pulse.app / analytics</text>
        <circle cx="176" cy="210" r="88" stroke="rgba(129,140,248,0.22)" stroke-width="18" fill="none"/>
        <circle cx="176" cy="210" r="88" stroke="#818cf8" stroke-width="18" fill="none" stroke-linecap="round" stroke-dasharray="360 192" transform="rotate(-90 176 210)"/>
        <circle cx="176" cy="210" r="88" stroke="#22d3ee" stroke-width="18" fill="none" stroke-linecap="round" stroke-dasharray="110 442" stroke-dashoffset="-360" transform="rotate(-90 176 210)"/>
        <text x="176" y="202" text-anchor="middle" fill="#e0e7ff" font-size="28" font-family="system-ui,sans-serif" font-weight="700">68%</text>
        <text x="176" y="228" text-anchor="middle" fill="#94a3b8" font-size="12" font-family="monospace">LIVE</text>
        <rect x="320" y="100" width="168" height="110" rx="14" fill="rgba(34,211,238,0.08)" stroke="rgba(34,211,238,0.4)"/>
        <text x="340" y="140" fill="#94a3b8" font-size="13" font-family="monospace">ACTIVE</text>
        <text x="340" y="182" fill="#e0f2fe" font-size="32" font-family="system-ui,sans-serif" font-weight="700">1.2k</text>
        <rect x="508" y="100" width="168" height="110" rx="14" fill="rgba(52,211,153,0.08)" stroke="rgba(52,211,153,0.4)"/>
        <text x="528" y="140" fill="#94a3b8" font-size="13" font-family="monospace">UPTIME</text>
        <text x="528" y="182" fill="#bbf7d0" font-size="32" font-family="system-ui,sans-serif" font-weight="700">99.9%</text>
        <rect x="320" y="232" width="356" height="148" rx="14" fill="rgba(7,21,37,0.75)" stroke="rgba(129,140,248,0.3)"/>
        <rect x="344" y="260" width="250" height="16" rx="6" fill="rgba(34,211,238,0.75)"/>
        <rect x="344" y="292" width="188" height="16" rx="6" fill="rgba(129,140,248,0.7)"/>
        <rect x="344" y="324" width="290" height="16" rx="6" fill="rgba(251,146,60,0.65)"/>
        <text x="610" y="274" fill="#64748b" font-size="12" font-family="monospace">API</text>
        <text x="610" y="306" fill="#64748b" font-size="12" font-family="monospace">UI</text>
        <text x="610" y="338" fill="#64748b" font-size="12" font-family="monospace">QA</text>
      </svg>
    </div>`;
}

function caseArt(c) {
  if (c.useSvg === "pulse") return pulseSvg();
  if (c.useSvg === "finance" || c.useSvg === true) return financeSvg();
  return `<img src="${esc(c.image)}" alt="${esc(c.title)} project preview by Sharifuz Zaman" width="1200" height="750" loading="lazy" decoding="async" />`;
}

function seoFor(c) {
  const s = CASE_SEO[c.slug];
  if (!s) throw new Error(`Missing CASE_SEO for ${c.slug}`);
  return s;
}

function fileLastmod(relPath) {
  try {
    return statSync(resolve(ROOT, relPath)).mtime.toISOString().slice(0, 10);
  } catch {
    return BUILD_DATE;
  }
}

function relatedCases(c) {
  const same = CASES.filter((x) => x.cat === c.cat && x.slug !== c.slug).slice(0, 2);
  return same;
}

function proofBlock(c) {
  const p = c.proof;
  if (p.kind === "sqa") {
    return `<section class="cs-proof liquid-glass liquid-glass--card cs-reveal" data-accent="sqa"${draftAttr(c)}>
      <span class="lg-shine"></span>
      <h2>Proof</h2>
      <div class="cs-proof-grid">
        <div class="cs-gauge" style="--p:${p.pass}">
          <span class="cs-gauge-val">${p.pass}%</span>
          <span class="cs-gauge-label mono">Pass rate</span>
        </div>
        <div class="cs-proof-stat">
          <strong>${esc(p.cases)}</strong>
          <span class="mono">Cases executed</span>
        </div>
        <div class="cs-defect-table-wrap">
          <table class="cs-defect-table">
            <thead><tr><th>Severity</th><th>Count</th></tr></thead>
            <tbody>
              ${p.defects.map((d) => `<tr><td>${esc(d.sev)}</td><td>${esc(d.count)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <ul class="cs-tools" aria-label="QA tools">
        ${p.tools.map((t) => `<li class="cs-tool">${esc(t)}</li>`).join("")}
      </ul>
    </section>`;
  }
  if (p.kind === "web") {
    return `<section class="cs-proof liquid-glass liquid-glass--card cs-reveal" data-accent="web"${draftAttr(c)}>
      <span class="lg-shine"></span>
      <h2>Proof</h2>
      <div class="cs-proof-grid">
        <div class="cs-ring" style="--score:${p.lighthouse}">
          <span class="cs-ring-val">${p.lighthouse}</span>
          <span class="cs-ring-label mono">Lighthouse</span>
        </div>
        <div class="cs-ba">
          <div><span class="mono">Before</span><strong>${esc(p.before)}</strong></div>
          <div><span class="mono">After</span><strong>${esc(p.after)}</strong></div>
        </div>
        <ul class="cs-stack-list">
          ${p.stack.map((s) => `<li>${esc(s)}</li>`).join("")}
        </ul>
      </div>
    </section>`;
  }
  if (p.kind === "design") {
    return `<section class="cs-proof liquid-glass liquid-glass--card cs-reveal" data-accent="design"${draftAttr(c)}>
      <span class="lg-shine"></span>
      <h2>Proof</h2>
      <div class="cs-color-strip" aria-label="Color system">
        ${p.colors.map((hex) => `<span style="--sw:${hex}" title="${esc(hex)}"></span>`).join("")}
      </div>
      <div class="cs-type-spec">
        ${p.type.map((t) => `<p>${esc(t)}</p>`).join("")}
      </div>
      <ul class="cs-check-list">
        ${p.delivers.map((d) => `<li>${esc(d)}</li>`).join("")}
      </ul>
    </section>`;
  }
  return `<section class="cs-proof liquid-glass liquid-glass--card cs-reveal" data-accent="video"${draftAttr(c)}>
      <span class="lg-shine"></span>
      <h2>Proof</h2>
      <div class="cs-proof-grid cs-proof-grid--video">
        <div class="cs-proof-stat">
          <strong>${esc(p.retention)}</strong>
          <span class="mono">Retention focus</span>
        </div>
        <div class="cs-proof-stat">
          <strong>${esc(p.runtime)}</strong>
          <span class="mono">Runtime</span>
        </div>
        <ul class="cs-tools" aria-label="Deliverable formats">
          ${p.formats.map((f) => `<li class="cs-tool">${esc(f)}</li>`).join("")}
        </ul>
      </div>
    </section>`;
}

function navHtml() {
  return `<header class="nav" data-nav>
    <div class="nav-glass liquid-glass liquid-glass--bar" aria-hidden="true"><span class="lg-shine"></span></div>
        <a href="/#home" class="srf-mark" data-srf-mark aria-label="SRF - Sharifuz Zaman, home">
      <span class="srf-mark__stage" data-srf-stage>
        <span class="srf-mark__chip glass liquid-glass" data-srf-chip>
          <span class="lg-shine"></span>
          <span class="srf-mark__text" aria-hidden="true">
            <span class="srf-mark__letters" data-srf-letters>SRF</span>
            <span class="srf-mark__caret" data-srf-caret hidden>▮</span>
          </span>
        </span>
      </span>
    </a>
    <nav class="nav-desktop" aria-label="Primary" data-nav-desktop>
      <span class="nav-pill liquid-glass" data-nav-pill aria-hidden="true"><span class="lg-shine"></span></span>
      <a href="/#home" data-nav-link data-section="home"><sup>I</sup> <span class="c-cyan">//</span> home</a>
      <a href="/#services" data-nav-link data-section="services"><sup>II</sup> <span class="c-cyan">//</span> services</a>
      <a href="/#work" data-nav-link data-section="work" class="is-active"><sup>III</sup> <span class="c-cyan">//</span> work</a>
      <a href="/#process" data-nav-link data-section="process"><sup>IV</sup> <span class="c-cyan">//</span> process</a>
      <a href="/#about" data-nav-link data-section="about"><sup>V</sup> <span class="c-cyan">//</span> about</a>
      <a href="/#contact" data-nav-link data-section="contact"><sup>VI</sup> <span class="c-cyan">//</span> contact</a>
    </nav>
    <span class="nav-avail liquid-glass liquid-glass--green mono" aria-label="Availability status">
      <span class="lg-shine"></span><span class="avail-dot" aria-hidden="true"></span> Available for projects
    </span>
    <a class="nav-hire liquid-glass liquid-glass--cyan" href="/#contact"><span class="lg-shine"></span>Hire me <span aria-hidden="true">→</span></a>
    <button class="nav-dots liquid-glass" type="button" data-burger data-nav-dots aria-label="Menu" aria-expanded="false" aria-controls="nav-drawer">
      <span class="lg-shine"></span>
      <span class="nav-dots__scene" aria-hidden="true">
        <span class="nav-dots__dot" data-dot="0"></span>
        <span class="nav-dots__dot" data-dot="1"></span>
        <span class="nav-dots__dot" data-dot="2"></span>
      </span>
    </button>
  </header>
  <div class="nav-drawer" id="nav-drawer" data-nav-drawer role="dialog" aria-modal="true" aria-label="Menu" hidden>
    <button type="button" class="nav-drawer__backdrop" data-drawer-close tabindex="-1" aria-label="Close menu"></button>
    <nav class="nav-drawer__panel" data-drawer-panel>
      <button type="button" class="nav-dots menu-close liquid-glass" data-menu-close data-drawer-close aria-label="Close menu">
        <span class="lg-shine"></span>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" stroke="#22d3ee" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="nav-drawer__links">
        <a href="/#home" data-drawer-link data-section="home"><sup>I</sup> <span class="c-cyan">//</span> home</a>
        <a href="/#services" data-drawer-link data-section="services"><sup>II</sup> <span class="c-cyan">//</span> services</a>
        <a href="/#work" data-drawer-link data-section="work"><sup>III</sup> <span class="c-cyan">//</span> work</a>
        <a href="/#process" data-drawer-link data-section="process"><sup>IV</sup> <span class="c-cyan">//</span> process</a>
        <a href="/#about" data-drawer-link data-section="about"><sup>V</sup> <span class="c-cyan">//</span> about</a>
        <a href="/#contact" data-drawer-link data-section="contact"><sup>VI</sup> <span class="c-cyan">//</span> contact</a>
      </div>
      <div class="nav-drawer__divider" aria-hidden="true"></div>
      <div class="nav-drawer__foot">
        <span class="nav-drawer__avail liquid-glass liquid-glass--green mono">
          <span class="lg-shine"></span>
          <span class="avail-dot" aria-hidden="true"></span>
          Available for projects
        </span>
        <a class="nav-drawer__hire liquid-glass liquid-glass--cyan" href="/#contact" data-drawer-link>
          <span class="lg-shine"></span>
          Hire me <span aria-hidden="true">→</span>
        </a>
      </div>
    </nav>
  </div>`;
}

function footerHtml() {
  return `<footer class="premium-footer" id="footer">
    <div class="footer-aurora" aria-hidden="true"></div>
    <div class="footer-inner">
      <div class="footer-left">
        <div class="footer-cta">
          <p class="mono footer-kicker">● OPEN FOR NEW PROJECTS - DHAKA · WORLDWIDE</p>
          <h2 class="footer-title">
            <span class="footer-title-line">Let’s build something</span>
            <span class="footer-title-line"><em>sky-level</em> together.</span>
          </h2>
          <div class="footer-cta-row">
            <a class="footer-cta-primary liquid-glass liquid-glass--cyan" href="/#contact">
              <span class="lg-shine"></span>
              Start a project <span aria-hidden="true">→</span>
            </a>
            <button
              type="button"
              class="footer-copy-chip liquid-glass"
              data-copy="sharifuzofc@gmail.com"
              aria-label="Copy email address sharifuzofc@gmail.com"
            >
              <span class="lg-shine"></span>
              <span data-copy-label>sharifuzofc@gmail.com</span>
              <span class="sr-only" aria-live="polite" data-copy-live></span>
            </button>
          </div>
        </div>
        <nav class="footer-cols footer-cols--nav" aria-label="Footer">
          <div>
            <h3 class="mono">Navigate</h3>
            <ul>
              <li><a class="footer-link" href="/#home">Home</a></li>
              <li><a class="footer-link" href="/#services">Services</a></li>
              <li><a class="footer-link" href="/#work">Selected work</a></li>
              <li><a class="footer-link" href="/#process">Process</a></li>
              <li><a class="footer-link" href="/#about">About Sharifuz Zaman</a></li>
              <li><a class="footer-link" href="/#contact">Contact</a></li>
            </ul>
          </div>
          <div>
            <h3 class="mono">Services</h3>
            <ul>
              <li>
                <a class="footer-link footer-svc" href="/#svc-web">
                  <span class="footer-svc-dot" style="--svc:#22d3ee" aria-hidden="true"></span>Web app development
                </a>
              </li>
              <li>
                <a class="footer-link footer-svc" href="/#svc-sqa">
                  <span class="footer-svc-dot" style="--svc:#34d399" aria-hidden="true"></span>SQA engineering
                </a>
              </li>
              <li>
                <a class="footer-link footer-svc" href="/#svc-design">
                  <span class="footer-svc-dot" style="--svc:#a78bfa" aria-hidden="true"></span>Graphics design
                </a>
              </li>
              <li>
                <a class="footer-link footer-svc" href="/#svc-video">
                  <span class="footer-svc-dot" style="--svc:#fb923c" aria-hidden="true"></span>Video editing
                </a>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <div class="footer-connect-col">
          <h3 class="mono">Connect</h3>
          <div class="footer-connect">
            <div class="footer-connect-group">
              <div class="footer-connect-grid">
                <a class="footer-connect-link" data-brand="linkedin" href="https://www.linkedin.com/in/sharifuzofc/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn - sharifuzofc">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg></span>
                  <span class="footer-connect-label">LinkedIn</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
                <a class="footer-connect-link" data-brand="whatsapp" href="https://wa.me/8801919729159" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp - +880 1919-729159">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg></span>
                  <span class="footer-connect-label">WhatsApp</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
                <a class="footer-connect-link" data-brand="globe" href="https://azantor.xyz/" target="_blank" rel="noopener noreferrer" aria-label="My Brother - AZ Antor at azantor.xyz">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg></span>
                  <span class="footer-connect-label">My Brother - AZ Antor</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <div class="footer-connect-group">
              <h4 class="mono footer-connect-sub">Podcast</h4>
              <div class="footer-connect-grid">
                <a class="footer-connect-link" data-brand="mic" href="https://azapodcast.com/" target="_blank" rel="noopener noreferrer" aria-label="AZA Execution Podcast website">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg></span>
                  <span class="footer-connect-label">AZA Execution Podcast</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <div class="footer-connect-group">
              <h4 class="mono footer-connect-sub">Facebook</h4>
              <div class="footer-connect-grid">
                <a class="footer-connect-link" data-brand="facebook" href="https://www.facebook.com/azademyofficial" target="_blank" rel="noopener noreferrer" aria-label="AZADEMY on Facebook">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></span>
                  <span class="footer-connect-label">AZADEMY</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
                <a class="footer-connect-link" data-brand="facebook" href="https://www.facebook.com/azapod" target="_blank" rel="noopener noreferrer" aria-label="AZA Execution Podcast on Facebook">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></span>
                  <span class="footer-connect-label">AZA Execution Podcast</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <div class="footer-connect-group">
              <h4 class="mono footer-connect-sub">YouTube</h4>
              <div class="footer-connect-grid">
                <a class="footer-connect-link" data-brand="youtube" href="https://www.youtube.com/@azapod" target="_blank" rel="noopener noreferrer" aria-label="AZA Execution Podcast on YouTube">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg></span>
                  <span class="footer-connect-label">AZA Execution Podcast</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
                <a class="footer-connect-link" data-brand="youtube" href="https://www.youtube.com/@azademy/videos" target="_blank" rel="noopener noreferrer" aria-label="AZADEMY on YouTube">
                  <span class="footer-connect-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg></span>
                  <span class="footer-connect-label">AZADEMY</span>
                  <span class="footer-connect-arrow" aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <a class="footer-phone mono" href="tel:+8801919729159">+880 1919-729159</a>
          </div>
      </div>
    </div>
    <div class="footer-bar">
      <p class="footer-copy">© 2026 AZAdemy Studio</p>
      <p class="mono footer-terminal" aria-label="Built, tested, branded, and edited by one person">
        $ built · tested · branded · edited - by one person<span class="nav-logo-cursor" aria-hidden="true">_</span>
      </p>
      <a class="footer-top-chip liquid-glass" href="#top" data-footer-top>
        <span class="lg-shine"></span>Back to top ↑
      </a>
    </div>
  </footer>
  <button class="to-top liquid-glass" data-back-to-top aria-label="Back to top"><span class="lg-shine"></span>↑</button>`;
}

function renderCase(c, next, prev) {
  const meta = ACCENT[c.cat];
  const seo = seoFor(c);
  const url = `${SITE}/work/${c.slug}.html`;
  const ogImage = `${SITE}${seo.ogPath}`;
  const art = caseArt(c);
  const published = `${c.year}-06-01`;
  const updated = fileLastmod(`work/${c.slug}.html`);
  const related = relatedCases(c);
  const schemaType = c.cat === "web" ? "SoftwareApplication" : "CreativeWork";

  const briefBody = c.brief.startsWith("<!--")
    ? `${c.brief}\n          <p class="cs-draft-copy"${draftAttr(c)}>Product needed a clear, shippable outcome - scoped tightly, executed end-to-end, and validated before handoff.</p>`
    : `<p>${esc(c.brief)}</p>`;

  const relatedHtml =
    related.length > 0
      ? `<section class="cs-related cs-reveal" aria-label="Related case studies">
        <h2>Related ${meta.badge.toLowerCase()} work</h2>
        <ul class="cs-related-list">
          ${related
            .map(
              (r) => `<li><a href="/work/${r.slug}.html">${esc(seoFor(r).primary)} - ${esc(r.short)}</a></li>`
            )
            .join("\n          ")}
        </ul>
      </section>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
${securityMetaHtml()}
  <title>${esc(seo.title)}</title>
  <meta name="description" content="${esc(seo.description)}" />
  <meta name="author" content="Sharifuz Zaman" />
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" />
  <meta name="theme-color" content="${THEME}" />
  <link rel="canonical" href="${url}" />
  <meta property="og:title" content="${esc(seo.title)}" />
  <meta property="og:description" content="${esc(seo.description)}" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${url}" />
  <meta property="og:site_name" content="Sharifuz Zaman" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:image" content="${esc(ogImage)}" />
  <meta property="og:image:alt" content="${esc(seo.ogAlt)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(seo.title)}" />
  <meta name="twitter:description" content="${esc(seo.description)}" />
  <meta name="twitter:image" content="${esc(ogImage)}" />
  <meta name="twitter:image:alt" content="${esc(seo.ogAlt)}" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="icon" href="/assets/images/favicon.ico" sizes="any" />
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/images/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/images/favicon-48.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/images/apple-touch-icon.png" />
  <link rel="preconnect" href="https://api.fontshare.com" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" as="style" href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&f[]=satoshi@400,500,700&display=swap" />
  <link href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&f[]=satoshi@400,500,700&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": "${PERSON_ID}",
        "name": "Sharifuz Zaman",
        "url": "${SITE}/",
        "copyrightHolder": { "@id": "${PERSON_ID}" }
      },
      {
        "@type": "${schemaType}",
        "@id": "${url}#work",
        "name": "${esc(c.title)}",
        "headline": "${esc(seo.title)}",
        "description": "${esc(seo.description)}",
        "url": "${url}",
        "image": "${esc(ogImage)}",
        "datePublished": "${published}",
        "dateModified": "${updated}",
        "inLanguage": "en",
        "keywords": "${esc([seo.primary, c.role, ...c.tools.slice(0, 4)].join(", "))}",
        "about": "${esc(seo.primary)}",
        "author": { "@id": "${PERSON_ID}" },
        "copyrightHolder": { "@id": "${PERSON_ID}" },
        "copyrightYear": 2026
      },
      {
        "@type": "BreadcrumbList",
        "@id": "${url}#breadcrumb",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "${SITE}/" },
          { "@type": "ListItem", "position": 2, "name": "Work", "item": "${SITE}/#work" },
          { "@type": "ListItem", "position": 3, "name": "${esc(c.short)}", "item": "${url}" }
        ]
      }
    ]
  }
  </script>
  <script type="module" src="/src/case-study.js"></script>
</head>
<body class="cs-body" data-case="${esc(c.slug)}" data-discipline="${esc(c.cat)}" data-sz-origin="sharifuzofc.github.io">
  ${navHtml()}

  <main class="cs-page" id="top">
    <div class="cs-wrap">
      <nav class="cs-breadcrumb mono" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <a href="/#work">Work</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${esc(c.short)}</span>
      </nav>

      <article>
      <header class="cs-hero cs-reveal">
        <span class="proj-badge ${meta.class} mono">${meta.badge}</span>
        <h1 class="cs-title">${esc(c.title)}</h1>
        <p class="cs-outcome">${esc(c.outcome)}</p>
        <p class="cs-seo-lead">${esc(seo.primary)} by Sharifuz Zaman - ${esc(c.role)} using ${esc(c.tools.slice(0, 3).join(", "))}.</p>
        <ul class="cs-meta" aria-label="Project meta">
          <li class="cs-chip mono"><span>Role</span>${esc(c.role)}</li>
          <li class="cs-chip mono"><span>Tools</span>${esc(c.tools.slice(0, 3).join(" · "))}</li>
          <li class="cs-chip mono"><span>Year</span>${esc(c.year)}</li>
          <li class="cs-chip mono"><span>Type</span>${esc(c.type)}</li>
        </ul>
        <p class="cs-updated mono">Last updated: <time datetime="${updated}">${updated}</time></p>
      </header>

      <figure class="cs-visual liquid-glass liquid-glass--card cs-reveal" data-accent="${meta.css}">
        <span class="lg-shine"></span>
        ${art}
      </figure>

      <section class="cs-overview cs-reveal"${draftAttr(c)}>
        <div class="cs-panel liquid-glass liquid-glass--tile">
          <span class="lg-shine"></span>
          <h2>The problem</h2>
          ${briefBody}
        </div>
        <div class="cs-panel liquid-glass liquid-glass--tile">
          <span class="lg-shine"></span>
          <h2>My role as ${esc(c.role)}</h2>
          <p${draftClass(c) ? ' class="cs-draft-copy"' + draftAttr(c) : ""}>${esc(c.myRole)}</p>
        </div>
      </section>

      <section class="cs-process cs-reveal">
        <h2>Process &amp; tools</h2>
        <ol class="cs-steps">
          ${c.process
            .map(
              (s) => `<li class="cs-step liquid-glass liquid-glass--tile">
            <span class="lg-shine"></span>
            <span class="cs-step-n mono">${s.n}</span>
            <h3>${esc(s.t)}</h3>
            <p${c.draft ? ' class="cs-draft-copy" data-draft="true"' : ""}>${esc(s.d)}</p>
          </li>`
            )
            .join("\n          ")}
        </ol>
      </section>

      ${proofBlock(c)}

      <section class="cs-result cs-reveal"${draftAttr(c)}>
        <h2>Measurable outcome</h2>
        <p class="cs-result-copy${draftClass(c)}"${c.draft ? ' data-draft="true"' : ""}>${esc(c.result)}</p>
        <ul class="cs-stat-row">
          ${c.stats
            .map(
              (s) => `<li class="stat-tile liquid-glass liquid-glass--tile">
            <span class="lg-shine"></span>
            <span class="stat-tile-value">${esc(s.v)}</span>
            <span class="stat-tile-label">${esc(s.l)}</span>
          </li>`
            )
            .join("\n          ")}
        </ul>
      </section>

      ${relatedHtml}

      <aside class="cs-next-banner liquid-glass liquid-glass--card cs-reveal">
        <span class="lg-shine"></span>
        <div>
          <p class="cs-next-label mono">Next project</p>
          <p class="cs-next-title">${esc(next.title)}</p>
        </div>
        <div class="cs-next-actions">
          <a class="cs-next-link" href="/work/${next.slug}.html">View ${esc(next.short)} case study <span aria-hidden="true">→</span></a>
          ${prev ? `<a class="cs-all-link mono" href="/work/${prev.slug}.html">← ${esc(prev.short)} case study</a>` : ""}
          <a class="cs-all-link mono" href="/#work">← Back to selected work</a>
        </div>
      </aside>

      <p class="cs-cta-slim">
        Want results like this?
        <a href="/#contact">Contact Sharifuz Zaman to start a project <span aria-hidden="true">→</span></a>
      </p>
      </article>
    </div>
  </main>

  ${footerHtml()}
</body>
</html>
`;
}

function writeSitemap() {
  mkdirSync(PUBLIC, { recursive: true });
  const homeLastmod = fileLastmod("index.html");
  /* Section fragment URLs — Google often ignores fragments; kept for completeness + AI crawlers */
  const sectionAnchors = [
    "services",
    "work",
    "process",
    "about",
    "contact",
  ].map((id) => ({
    loc: `${SITE}/#${id}`,
    priority: "0.7",
    lastmod: homeLastmod,
    changefreq: "monthly",
  }));
  const urls = [
    {
      loc: `${SITE}/`,
      priority: "1.0",
      lastmod: homeLastmod,
      changefreq: "weekly",
    },
    ...sectionAnchors,
    ...CASES.map((c) => ({
      loc: `${SITE}/work/${c.slug}.html`,
      priority: "0.8",
      lastmod: fileLastmod(`work/${c.slug}.html`),
      changefreq: "monthly",
    })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq || "monthly"}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  writeFileSync(resolve(PUBLIC, "sitemap.xml"), xml, "utf8");

  const homeImg = `  <url>
    <loc>${SITE}/</loc>
    <image:image>
      <image:loc>${SITE}/assets/images/og-home.jpg</image:loc>
      <image:title>Sharifuz Zaman portfolio</image:title>
      <image:caption>Sharifuz Zaman - web developer and SQA engineer, Dhaka · Worldwide</image:caption>
    </image:image>
    <image:image>
      <image:loc>${SITE}/assets/sharifuz-zaman-web-developer.webp</image:loc>
      <image:title>Sharifuz Zaman portrait</image:title>
      <image:caption>Sharifuz Zaman, freelance web developer and SQA engineer based in Dhaka</image:caption>
    </image:image>
  </url>`;

  const imgEntries = CASES.map((c) => {
    const seo = seoFor(c);
    return `  <url>
    <loc>${SITE}/work/${c.slug}.html</loc>
    <image:image>
      <image:loc>${SITE}${seo.ogPath}</image:loc>
      <image:title>${esc(c.title)}</image:title>
      <image:caption>${esc(seo.ogAlt)}</image:caption>
    </image:image>
  </url>`;
  }).join("\n");

  const imgXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${homeImg}
${imgEntries}
</urlset>
`;
  writeFileSync(resolve(PUBLIC, "sitemap-images.xml"), imgXml, "utf8");
  console.log("wrote sitemap.xml + sitemap-images.xml");
}

function writeLlmsTxt() {
  const caseLines = CASES.map((c) => `- ${c.title}: ${SITE}/work/${c.slug}.html`).join("\n");
  const txt = `# Sharifuz Zaman

> Web App Developer, SQA Engineer, Graphics Designer, and Video Editor based in Dhaka, Bangladesh. Works with clients worldwide through AZAdemy Studio.

## Who
Sharifuz Zaman (also: sharifuzofc) delivers one accountable pipeline: build → test → design → edit.

## Services
- Web app development (React, JavaScript, REST APIs)
- SQA engineering (Selenium, Cypress, Postman, JMeter, TestRail)
- Graphics design (Figma, Photoshop, Illustrator, brand kits)
- Video editing (Premiere Pro, After Effects, Reels & ads)

## Key pages
- Home / portfolio: ${SITE}/
- Services: ${SITE}/#services
- Selected work: ${SITE}/#work
- Process: ${SITE}/#process
- About: ${SITE}/#about
- Contact: ${SITE}/#contact

## Case studies
${caseLines}

## Contact
- Email: sharifuzofc@gmail.com
- Phone: +880 1919-729159
- GitHub: https://github.com/sharifuzofc
- LinkedIn: https://www.linkedin.com/in/sharifuzofc/
- Facebook: https://www.facebook.com/sharifuzz/
- Instagram: https://www.instagram.com/muhammad_sharifuz/
- Location: Dhaka, Bangladesh · Worldwide remote

## Profiles (entity consolidation)
Use the same website URL (${SITE}/) on every platform profile.

## Optional
- Sitemap: ${SITE}/sitemap.xml
- Image sitemap: ${SITE}/sitemap-images.xml
- robots.txt: ${SITE}/robots.txt
`;
  writeFileSync(resolve(PUBLIC, "llms.txt"), txt, "utf8");
  console.log("wrote llms.txt");
}

mkdirSync(OUT, { recursive: true });
CASES.forEach((c, i) => {
  const next = CASES[(i + 1) % CASES.length];
  const prev = CASES[(i - 1 + CASES.length) % CASES.length];
  const html = renderCase(c, next, prev);
  const path = resolve(OUT, `${c.slug}.html`);
  writeFileSync(path, html, "utf8");
  console.log("wrote", path);
});
writeSitemap();
writeLlmsTxt();

console.log(`\nGenerated ${CASES.length} case pages + crawl assets.`);

