/**
 * QA / Tester eye — original brand SVG (magenta #e879f9).
 * Ripple scan rings + self-drawing checkmark.
 * Not derived from any copyrighted eye design.
 */

const NS = "http://www.w3.org/2000/svg";
const ACCENT = "#e879f9";

function el(name, attrs = {}, children = []) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}

function eyelidPath() {
  return "M 8 50 Q 50 12 92 50 Q 50 88 8 50 Z";
}

/**
 * @param {{ id?: string, reducedDetail?: boolean }} [opts]
 * @returns {SVGSVGElement}
 */
export function createQaEye(opts = {}) {
  const id = opts.id || "qa-eye";
  const reduced = !!opts.reducedDetail;
  const clipId = `${id}-clip`;
  const glowId = `${id}-glow`;
  const scleraId = `${id}-sclera`;

  const svg = el("svg", {
    class: "intro-eye intro-eye--qa",
    viewBox: "0 0 100 100",
    width: "100",
    height: "100",
    role: "img",
    "aria-label": "QA eye mark",
    focusable: "false",
    "shape-rendering": "geometricPrecision",
  });

  const defs = el("defs", {}, [
    el(
      "radialGradient",
      { id: scleraId, cx: "42%", cy: "38%", r: "62%" },
      [
        el("stop", { offset: "0%", "stop-color": "#fce8fb" }),
        el("stop", { offset: "55%", "stop-color": "#efb8ea" }),
        el("stop", { offset: "100%", "stop-color": "#c46eb8" }),
      ]
    ),
    el("clipPath", { id: clipId }, [el("path", { d: eyelidPath() })]),
    el(
      "filter",
      {
        id: glowId,
        x: "-40%",
        y: "-40%",
        width: "180%",
        height: "180%",
        "color-interpolation-filters": "sRGB",
      },
      [
        el("feGaussianBlur", {
          in: "SourceGraphic",
          stdDeviation: "1.6",
          result: "blur",
        }),
        el(
          "feMerge",
          {},
          [el("feMergeNode", { in: "blur" }), el("feMergeNode", { in: "SourceGraphic" })]
        ),
      ]
    ),
  ]);

  const lid = el(
    "g",
    {
      class: "intro-eye__lid",
      "data-eye-lid": "",
      style: "transform-box: fill-box; transform-origin: 50% 50%;",
    },
    [
      el("g", { class: "intro-eye__glow", "data-eye-glow": "" }, [
        el(
          "g",
          {
            class: "intro-eye__glow-halo",
            filter: `url(#${glowId})`,
          },
          [
            el("path", {
              d: eyelidPath(),
              fill: ACCENT,
              opacity: "0.42",
            }),
          ]
        ),
        el("g", { class: "intro-eye__crisp" }, [
          el("path", {
            class: "intro-eye__sclera",
            d: eyelidPath(),
            fill: `url(#${scleraId})`,
          }),
          el(
            "g",
            { class: "intro-eye__iris-wrap", "clip-path": `url(#${clipId})` },
            [
              el("circle", {
                class: "intro-eye__chroma intro-eye__chroma--r",
                cx: "49",
                cy: "50",
                r: "22",
                fill: "none",
                stroke: "#ff3355",
                "stroke-width": "1.2",
                opacity: "0.15",
              }),
              el("circle", {
                class: "intro-eye__chroma intro-eye__chroma--b",
                cx: "51",
                cy: "50",
                r: "22",
                fill: "none",
                stroke: "#3366ff",
                "stroke-width": "1.2",
                opacity: "0.15",
              }),
              el(
                "g",
                {
                  class: "intro-eye__iris",
                  "data-eye-iris": "",
                  opacity: "0",
                  "shape-rendering": "geometricPrecision",
                },
                buildIris(reduced)
              ),
              el("circle", {
                class: "intro-eye__pupil",
                cx: "50",
                cy: "50",
                r: "5.5",
                fill: "#05070d",
              }),
              el("path", {
                class: "intro-eye__check",
                "data-eye-check": "",
                d: "M 44 50 L 48.5 54.5 L 57 44",
                fill: "none",
                stroke: ACCENT,
                "stroke-width": "2.2",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "stroke-dasharray": "24",
                "stroke-dashoffset": "24",
              }),
              el("ellipse", {
                class: "intro-eye__spec",
                cx: "38.5",
                cy: "38",
                rx: "2.4",
                ry: "1.5",
                fill: "#ffffff",
                opacity: "0.92",
              }),
            ]
          ),
          el("path", {
            class: "intro-eye__rim",
            d: eyelidPath(),
            fill: "none",
            stroke: ACCENT,
            "stroke-width": "1.2",
            opacity: "0.55",
          }),
        ]),
      ]),
    ]
  );

  svg.append(defs, lid);
  return svg;
}

function buildIris(reduced) {
  const radii = reduced ? [22, 16, 10] : [24, 19, 14, 10, 6.5];
  const opacities = reduced
    ? [0.9, 0.65, 0.4]
    : [0.95, 0.75, 0.55, 0.4, 0.28];

  return radii.map((r, i) =>
    el("circle", {
      class: `intro-eye__scan intro-eye__scan--${i}`,
      "data-iris-scan": "",
      cx: "50",
      cy: "50",
      r: String(r),
      fill: "none",
      stroke: ACCENT,
      "stroke-width": i === 0 ? "1.45" : "1.2",
      opacity: String(opacities[i]),
      "shape-rendering": "geometricPrecision",
      style: "transform-box: fill-box; transform-origin: 50% 50%;",
    })
  );
}

export { ACCENT as QA_EYE_ACCENT };
