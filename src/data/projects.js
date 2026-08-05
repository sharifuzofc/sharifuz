/**
 * Modal-ready project list - single source of truth derived from CASES.
 * Homepage cards open the modal; case pages still generate from the same CASES.
 */
import { ACCENT, CASES } from "./cases.mjs";

function cleanText(s, fallback = "") {
  const t = String(s ?? "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
  return t || fallback;
}

/**
 * @typedef {{
 *   id: string,
 *   slug: string,
 *   title: string,
 *   category: string,
 *   categoryKey: string,
 *   badgeClass: string,
 *   tagline: string,
 *   description: string,
 *   longDescription: string,
 *   whatIDid: string[],
 *   techStack: string[],
 *   metrics: { value: string, label: string }[],
 *   images: string[],
 *   liveUrl: string | null,
 *   repoUrl: string | null,
 *   role: string,
 *   year: string,
 *   type: string,
 *   mockup: { kind: 'svg' | 'image' | 'none', key?: string, src?: string },
 *   featured?: boolean,
 * }} Project
 */

/** @type {Project[]} */
export const PROJECTS = CASES.map((c) => {
  const accent = ACCENT[c.cat] || ACCENT.web;
  const description = cleanText(
    c.brief,
    `${c.short} - ${c.outcome}. Built as ${c.role.toLowerCase()} work.`
  );
  const longDescription = cleanText(c.result, c.outcome);
  const whatIDid = Array.isArray(c.process)
    ? c.process.map((step) => `${step.t} - ${step.d}`)
    : [cleanText(c.myRole)];

  /** @type {Project['mockup']} */
  let mockup = { kind: "none" };
  if (c.useSvg === "finance" || c.useSvg === "pulse") {
    mockup = { kind: "svg", key: c.useSvg };
  } else if (c.image) {
    mockup = { kind: "image", src: c.image };
  }

  return {
    id: c.slug,
    slug: c.slug,
    title: c.title,
    category: accent.badge,
    categoryKey: c.cat,
    badgeClass: accent.class,
    tagline: c.outcome,
    description,
    longDescription,
    whatIDid,
    techStack: [...c.tools],
    metrics: (c.stats || []).map((s) => ({ value: s.v, label: s.l })),
    images: c.image ? [c.image] : [],
    liveUrl: c.liveUrl || null,
    repoUrl: c.repoUrl || null,
    role: c.role,
    year: c.year,
    type: c.type,
    mockup,
    featured: c.slug === "finance",
  };
});

const bySlug = new Map(PROJECTS.map((p) => [p.slug, p]));

/** @param {string} slug */
export function getProject(slug) {
  return bySlug.get(slug) || null;
}

export function getProjectSlugs() {
  return PROJECTS.map((p) => p.slug);
}

export { ACCENT, CASES };
