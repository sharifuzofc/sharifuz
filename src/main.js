/* CSS first — Vite emits these as (ideally single) render-blocking stylesheet(s) */
import "./styles/tokens.css";
import "../assets/css/responsive-foundations.css";
import "../assets/css/style.css";
import "../assets/css/liquid-glass.css";
import "../assets/css/boot-intro.css";
import "../assets/css/cursor.css";
import "../assets/css/bubble-strip.css";
import "../assets/css/scroll-xp.css";
import "../assets/css/nav-mobile.css";

/* Ownership canary — bundles comment + data-sz-canary on <html> */
import "../assets/js/canary.js";

/* Boot intro first — gates hero letter rise via .intro-done */
import "../assets/js/boot-intro.js";

/* Three.js loaded via CDN in index.html before this module */
import "../assets/js/scene3d.js";
import "../assets/js/hero-switcher.js";
import "../assets/js/marquee.js";
import "../assets/js/footer-fx.js";
import "../assets/js/contact-form.js";
import "../assets/js/script.js";
import "../assets/js/srf-mark.js";
import "../assets/js/scroll-xp.js";
import "../assets/js/cursor.js";
import "../assets/js/bubble-strip.js";

/* Module CSS applied — reveal page chrome; dismiss static FOUC shield */
document.documentElement.classList.add("assets-ready");
if (typeof window.__dismissBootScreen === "function") {
  const introActive =
    !!document.getElementById("intro") &&
    !document.documentElement.classList.contains("intro-skip");
  window.__dismissBootScreen(introActive);
}
