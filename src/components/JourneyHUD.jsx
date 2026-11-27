import React, { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "../lib/gsap";
import { strip } from "../lib/strip";
import { scrollToSection } from "../utils/scrollHelper";

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * The journey's instruments: a ruler down the right edge with a tick for every stop (where it
 * really sits on the page; click to travel there), a marker riding your position, and two
 * readouts at the bottom: the stop you are at, and how far along you are.
 * Wide screens only; phones keep the page clean.
 */
export default function JourneyHUD({ stops }) {
  const rootRef = useRef(null);
  const pctRef = useRef(null);
  const topsRef = useRef([]);
  const [pos, setPos] = useState(() => stops.map(() => 0));
  const [active, setActive] = useState(0);

  useEffect(() => {
    let raf = 0;
    const max = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const p = clamp01(y / max());
      rootRef.current?.style.setProperty("--p", p.toFixed(4));
      if (pctRef.current) pctRef.current.textContent = String(Math.round(p * 100)).padStart(2, "0");
      const mid = y + window.innerHeight * 0.5;
      let i = 0;
      topsRef.current.forEach((top, k) => {
        if (top <= mid) i = k;
      });
      setActive(i);
    };

    const measure = () => {
      topsRef.current = stops.map((s) => {
        const inStrip = strip.anchor(s.id); // side by side in the film strip: where it is reached
        if (inStrip !== null) return inStrip + 1;
        const el = document.getElementById(s.id);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      });
      const m = max();
      setPos(topsRef.current.map((t) => clamp01(t / m)));
      update();
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    ScrollTrigger.addEventListener("refresh", measure);
    const late = setTimeout(measure, 1500); // after fonts and pins have settled
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      ScrollTrigger.removeEventListener("refresh", measure);
    };
  }, [stops]);

  const here = stops[active];

  return (
    <aside className={`hud ${active === 0 || stops[active]?.id === "timeline" ? "is-start" : ""}`} ref={rootRef} aria-label="Journey">
      <nav className="hud-ruler" aria-label="Stops on the journey">
        <div className="hud-ruler__track">
          {stops.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`hud-stop ${i === active ? "is-active" : ""} ${i < active ? "is-past" : ""}`}
              style={{ top: `${pos[i] * 100}%` }}
              onClick={() => scrollToSection(s.id)}
              aria-current={i === active ? "location" : undefined}
            >
              <span className="hud-stop__label">{s.label}</span>
              <span className="hud-stop__n">{s.n}</span>
            </button>
          ))}
          <span className="hud-ruler__marker" aria-hidden="true" />
        </div>
      </nav>

      <p className="hud-readout hud-readout--left" aria-live="polite">
        <span className="hud-readout__n">{here.n}</span>
        <span aria-hidden="true">—</span>
        <span>{here.label}</span>
      </p>
      <p className="hud-readout hud-readout--right" aria-hidden="true">
        Journey <b ref={pctRef}>00</b>%
      </p>
    </aside>
  );
}
