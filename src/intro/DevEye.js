/**
 * Developer eye — original brand SVG (cyan #22d3ee).
 * Concentric dashed rings + angle brackets + terminal caret.
 * Not derived from any copyrighted eye design.
 */

const NS = "http://www.w3.org/2000/svg";
const ACCENT = "#22d3ee";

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

/** Almond / lens eyelid from two quadratic curves (sharp corners). */
function eyelidPath() {
  return "M 8 50 Q 50 12 92 50 Q 50 88 8 50 Z";
}

/**
 * @param {{ id?: string, reducedDetail?: boolean }} [opts]
 * @returns {SVGSVGElement}
 */
export function createDevEye(opts = {}) {
  const id = opts.id || "dev-eye";
  const reduced = !!opts.reducedDetail;
  const clipId = `${id}-clip`;
  const glowId = `${id}-glow`;
  const scleraId = `${id}-sclera`;

  const svg = el("svg", {
    class: "intro-eye intro-eye--dev",
    viewBox: "0 0 100 100",
    width: "100",
    height: "100",
    role: "img",
    "aria-label": "Developer eye mark",
    focusable: "false",
    "shape-rendering": "geometricPrecision",
  });

  const defs = el("defs", {}, [
    el(
      "radialGradient",
      { id: scleraId, cx: "42%", cy: "38%", r: "62%" },
      [
        el("stop", { offset: "0%", "stop-color": "#e8f8fc" }),
        el("stop", { offset: "55%", "stop-color": "#b8e8f2" }),
        el("stop", { offset: "100%", "stop-color": "#6ec4d4" }),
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
      /* Opacity group — filter lives on silhouette sibling so iris stays vector-crisp */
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
              el("rect", {
                class: "intro-eye__caret",
                "data-eye-caret": "",
                x: "47.2",
                y: "47.5",
                width: "5.6",
                height: "1.6",
                rx: "0.3",
                fill: ACCENT,
              }),
              /* Hard catchlight — high opacity, small, no soft haze */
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
  const nodes = [];
  const rings = reduced
    ? [
        { r: 20, dash: "3 5", cls: "intro-eye__ring intro-eye__ring--a" },
        { r: 14, dash: "2 4", cls: "intro-eye__ring intro-eye__ring--b" },
      ]
    : [
        { r: 22, dash: "4 6", cls: "intro-eye__ring intro-eye__ring--a" },
        { r: 16, dash: "3 5", cls: "intro-eye__ring intro-eye__ring--b" },
        { r: 10, dash: "2 3.5", cls: "intro-eye__ring intro-eye__ring--c" },
      ];

  for (const ring of rings) {
    nodes.push(
      el("circle", {
        class: ring.cls,
        "data-iris-ring": "",
        cx: "50",
        cy: "50",
        r: String(ring.r),
        fill: "none",
        stroke: ACCENT,
        "stroke-width": "1.35",
        "stroke-dasharray": ring.dash,
        "stroke-linecap": "round",
        opacity: "0.85",
        "shape-rendering": "geometricPrecision",
        style: "transform-box: fill-box; transform-origin: 50% 50%;",
      })
    );
  }

  if (!reduced) {
    const brackets = el("g", {
      class: "intro-eye__brackets",
      "data-iris-brackets": "",
      style: "transform-box: fill-box; transform-origin: 50% 50%;",
    });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const r = 18;
      const x = 50 + Math.cos(angle) * r;
      const y = 50 + Math.sin(angle) * r;
      const isOpen = i % 2 === 0;
      /* Tiny chevron paths — code brackets, not decorative glyphs from media */
      const d = isOpen
        ? `M ${x - 2.2} ${y - 2.4} L ${x + 1.6} ${y} L ${x - 2.2} ${y + 2.4}`
        : `M ${x + 2.2} ${y - 2.4} L ${x - 1.6} ${y} L ${x + 2.2} ${y + 2.4}`;
      brackets.appendChild(
        el("path", {
          d,
          fill: "none",
          stroke: ACCENT,
          "stroke-width": "1.2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          opacity: "0.7",
          "shape-rendering": "geometricPrecision",
        })
      );
    }
    nodes.push(brackets);
  }

  nodes.push(
    el("circle", {
      cx: "50",
      cy: "50",
      r: "24",
      fill: ACCENT,
      opacity: "0.08",
    })
  );

  return nodes;
}

export { ACCENT as DEV_EYE_ACCENT };
