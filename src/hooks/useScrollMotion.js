import { useEffect } from "react";
import { gsap, ScrollTrigger, SplitText } from "../lib/gsap";

/**
 * Scroll motion for the page, set up from markup alone (the finprojukti.tech / LANGLOK
 * pattern, components/useReveals there):
 *   [data-reveal="lines"]  lines rise out of a mask when they scroll in (SplitText,
 *                          re-split on resize and font load)
 *   [data-chapter]         the hairline draws left → right, then the labels slide in
 *   #hero                  the hero content lifts off and fades as you scroll away
 * Off while motion is reduced: everything is simply there. Reverts cleanly on toggle.
 */
export function useScrollMotion(active) {
  useEffect(() => {
    if (!active) return undefined;
    const ctx = gsap.context(() => {
      document.querySelectorAll('[data-reveal="lines"]').forEach((el) => {
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.1,
              ease: "expo.out",
              stagger: 0.1,
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            }),
        });
      });

      document.querySelectorAll("[data-chapter]").forEach((el) => {
        gsap
          .timeline({ scrollTrigger: { trigger: el, start: "top 90%", once: true } })
          .from(el.querySelector("hr"), { scaleX: 0, transformOrigin: "left center", duration: 1.3, ease: "expo.out" })
          .from(el.querySelectorAll(".chapter__label > *"), { autoAlpha: 0, x: -14, stagger: 0.08, duration: 0.7 }, 0.2);
      });

      const hero = document.getElementById("hero");
      if (hero) {
        gsap.to(hero.querySelector(".hero-grid"), {
          yPercent: -14,
          autoAlpha: 0.15,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
        });
      }
    });
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [active]);
}
