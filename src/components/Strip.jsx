import React, { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { strip } from "../lib/strip";
import "../styles/strip.css";

/**
 * The film strip: the TV, About me, the Career journey and Skills side by side. On wide
 * screens with motion on, the strip holds the screen while you scroll: first the TV comes
 * closer, then everything moves left, one panel after the other. One line runs through it
 * all, drawn once and the same all the way (the time path's own bundle of strands, glow and
 * wave): out from behind the TV, through the middle of About me, along the years (the time
 * path keeps only its branches, ticks and cards), and on to the skills globe, where it
 * breaks into dots at the rim. It lights up to the middle of the screen as you travel, and
 * the bright "now" rides it there. Phones and reduced motion: the panels simply stack.
 *
 * Panels are its <section> children. A panel with [data-line] inside hears how far along that
 * element the middle of the screen is (lib/strip.js), so the time path's branches keep pace.
 */
const BEADS = 11; // the dots the line breaks into at the globe
const SVGNS = "http://www.w3.org/2000/svg";
export default function Strip({ children }) {
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const svgRef = useRef(null);
  const reduced = useReduced();

  useEffect(() => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const root = rootRef.current;
      const track = trackRef.current;
      const svg = svgRef.current;
      const [glowP, sA, sB, sC, baseP, litP, flowP] = svg.querySelectorAll("path");
      const beadsG = svg.querySelector(".strip__beads");
      const head = svg.querySelector(".tva__now");
      root.classList.add("is-on");
      strip.setActive(true);
      const panels = () => [...track.querySelectorAll(":scope > section")];
      const tv = track.querySelector(".tv");
      const zoom = () => window.innerHeight * 0.8; // the scroll spent bringing the TV closer
      const travel = () => Math.max(0, track.scrollWidth - window.innerWidth);
      let st = null;
      // where things are along the track (px from its left edge), measured on refresh
      const M = { from: 0, end: 0, rim: 0, pathFrom: 0, pathTo: 0, length: 1 };
      // the time path's wave, continued: the same y at the same place along the years
      const wave = (X, off = 0, phase = 0) => 60 + off + Math.sin((X - M.pathFrom) / 210 + phase) * 6;
      const lineD = (a, b, off = 0, phase = 0) => {
        let d = `M ${a.toFixed(1)} ${wave(a, off, phase).toFixed(1)}`;
        for (let X = Math.ceil(a / 20) * 20; X <= b; X += 20) d += ` L ${X} ${wave(X, off, phase).toFixed(1)}`;
        return d;
      };

      const measure = () => {
        const t = track.getBoundingClientRect();
        // the time path's line sets the height for the whole line, and for the panels
        const path = track.querySelector(".tva__line");
        if (path) {
          const r = path.getBoundingClientRect();
          root.style.setProperty("--line-y", `${Math.round(r.top + r.height / 2 - root.getBoundingClientRect().top)}px`);
        }
        const line = track.querySelector("[data-line]");
        if (line) {
          M.pathFrom = line.getBoundingClientRect().left - t.left;
          M.pathTo = M.pathFrom + line.offsetWidth;
        }
        // it starts behind the TV (the set hides its start, however close it has come)
        if (tv) {
          const r = tv.getBoundingClientRect();
          M.from = (r.left + r.right) / 2 - t.left;
        }
        // and ends at the dotted globe's rim (its dust is 84% of the ball, the globe 0.42 of
        // that across), the last stretch as dots
        const ball = track.querySelector(".globe__ball");
        M.rim = ball ? ball.getBoundingClientRect().left + ball.offsetWidth * 0.15 - t.left : track.scrollWidth;
        M.end = M.rim - 170;
        svg.setAttribute("width", String(track.scrollWidth));
        svg.setAttribute("viewBox", `0 0 ${track.scrollWidth} 120`);
        const d = lineD(M.from, M.end);
        [glowP, baseP, litP, flowP].forEach((el) => el.setAttribute("d", d));
        sA.setAttribute("d", lineD(M.from, M.end, -4, 0.9));
        sB.setAttribute("d", lineD(M.from, M.end, 3.5, 1.7));
        sC.setAttribute("d", lineD(M.from, M.end, -1.5, 2.6));
        M.length = litP.getTotalLength() || 1;
        litP.style.strokeDasharray = String(M.length);
        // the dots: smaller and fainter toward the rim, where the globe's own dust takes over
        beadsG.replaceChildren();
        for (let i = 0; i < BEADS; i++) {
          const k = i / (BEADS - 1);
          const X = M.end + 14 + k * 150;
          const c = document.createElementNS(SVGNS, "circle");
          c.setAttribute("cx", X.toFixed(1));
          c.setAttribute("cy", wave(X).toFixed(1));
          c.setAttribute("r", (2.4 - k * 1.3).toFixed(2));
          c.style.opacity = String(0.85 - k * 0.55);
          beadsG.appendChild(c);
        }
      };

      const apply = (dist) => {
        const z = Math.min(1, dist / zoom());
        const k = 0.68 + z * 0.32;
        if (tv) tv.style.setProperty("--zoom", k.toFixed(4));
        const x = Math.max(0, dist - zoom());
        track.style.transform = `translate3d(${-x}px, 0, 0)`;
        const mid = x + window.innerWidth / 2; // the middle of the screen, along the track
        // lit up to the middle of the screen; "now" rides there, into the dots, gone at the rim
        const lit = Math.min(1, Math.max(0, (mid - M.from) / Math.max(1, M.end - M.from)));
        litP.style.strokeDashoffset = String(M.length * (1 - lit));
        const hx = Math.min(mid, M.rim);
        head.setAttribute("transform", `translate(${hx.toFixed(1)} ${wave(hx).toFixed(1)})`);
        head.style.opacity = String(Math.max(0, Math.min(1, (M.rim - 10 - mid) / 120)));
        beadsG.querySelectorAll("circle").forEach((c) => c.classList.toggle("is-lit", Number(c.getAttribute("cx")) < mid));
        // the time path's branches keep pace with the middle of the screen
        for (const p of panels()) {
          if (p.querySelector("[data-line]")) {
            strip.report(p.id, Math.min(1, Math.max(0, (mid - M.pathFrom) / Math.max(1, M.pathTo - M.pathFrom))));
          }
        }
      };

      // the panels need their strip layout before anything is measured (and a setup that is
      // undone before then must not run at all)
      const raf = requestAnimationFrame(() => {
        st = ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: () => `+=${zoom() + travel()}`,
          pin: true,
          // it is made after the pins further down the page: it must be measured before them
          refreshPriority: 10,
          invalidateOnRefresh: true,
          onUpdate: (self) => apply(self.progress * (zoom() + travel())),
          onRefresh: (self) => {
            measure();
            apply(self.progress * (zoom() + travel()));
          },
        });
        // where each panel is reached: the TV at the start, the others once their left edge
        // meets the screen's; an inner anchor (the studio) a little before it is centred
        for (const p of panels()) {
          if (!p.id) continue;
          strip.setAnchor(p.id, () => (st ? st.start + (p.offsetLeft ? zoom() + p.offsetLeft : 0) : 0));
          p.querySelectorAll("[data-anchor]").forEach((a) =>
            strip.setAnchor(a.id, () => {
              const ax = a.getBoundingClientRect().left - track.getBoundingClientRect().left;
              return st ? st.start + zoom() + Math.max(0, ax - window.innerWidth * 0.25) : 0;
            })
          );
        }
        ScrollTrigger.refresh();
      });

      return () => {
        cancelAnimationFrame(raf);
        st?.kill();
        strip.clearAnchors();
        strip.setActive(false);
        root.classList.remove("is-on");
        root.style.removeProperty("--line-y");
        beadsG.replaceChildren();
        track.style.transform = "";
        tv?.style.removeProperty("--zoom");
      };
    });
    return () => mm.revert();
  }, [reduced]);

  return (
    <div className="strip" ref={rootRef}>
      <div className="strip__track" ref={trackRef}>
        <svg className="strip__svg tva" ref={svgRef} height="120" aria-hidden="true">
          <path className="tva__glow" />
          <path className="tva__strand" />
          <path className="tva__strand" />
          <path className="tva__strand" />
          <path className="tva__base" />
          <path className="tva__lit" />
          <path className="tva__flow" />
          <g className="strip__beads" />
          <g className="tva__now">
            <circle r="16" className="tva__now-halo" />
            <circle r="5" className="tva__now-core" />
          </g>
        </svg>
        {children}
      </div>
    </div>
  );
}
