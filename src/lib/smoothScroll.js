import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap, ScrollTrigger } from "./gsap";
import { strip } from "./strip";

/**
 * One Lenis instance for the page (window scroll), driven by the GSAP ticker so smooth
 * scrolling, ScrollTrigger and the space canvas share one clock. Modals pause it. App starts
 * it only while motion is on. The gap for the fixed header comes from `scroll-padding-top` on
 * <html> (global.css), which Lenis applies itself, so no offset is passed here.
 */
let lenis = null;
const tick = (time) => lenis?.raf(time * 1000);

export function initSmoothScroll() {
  if (lenis) return lenis;
  lenis = new Lenis({ autoRaf: false, lerp: 0.1, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  ScrollTrigger.refresh();
  return lenis;
}

export function destroySmoothScroll() {
  gsap.ticker.remove(tick);
  lenis?.destroy();
  lenis = null;
}

/** Current scroll velocity in px per frame (0 without Lenis). */
export const scrollVelocity = () => lenis?.velocity ?? 0;

export function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  // a section in the film strip is reached at a scroll position the strip knows
  const at = strip.anchor(id);
  if (at !== null) {
    if (lenis) lenis.scrollTo(at, { duration: 1.4, force: true });
    else window.scrollTo(0, at);
    return;
  }
  if (lenis) lenis.scrollTo(id === "hero" ? 0 : el, { duration: 1.2 });
  else el.scrollIntoView(); // honours scroll-padding-top too
}

/** Travel to a scroll position (px), smoothly when Lenis is on. */
export function scrollToY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1 });
  else window.scrollTo(0, y);
}

export function lockScroll(locked) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.style.overflow = locked ? "hidden" : "";
}
