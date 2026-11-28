import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Clip from "./Clip";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { scrollToY } from "../lib/smoothScroll";
import v1Shot from "../assets/projects/langlok.jpg";
import v2Video from "../assets/work/sprenia-v2.mp4";
import v2Poster from "../assets/work/sprenia-v2.webp";
import v3Video from "../assets/work/sprenia-v3.mp4";
import v3Poster from "../assets/work/sprenia-v3.webp";
import tourVideo from "../assets/work/sprenia-v3-tour.mp4";
import tourPoster from "../assets/work/sprenia-v3-tour.webp";

/*
 * One client, three versions of the site: LANGLOK (v1), renamed Sprénia (v2, as shown on
 * finprojukti.tech), then the new blue packaging (v3), and a look inside v3. The facts come
 * from data/projects.js (the Sprénia entry).
 */
const BEATS = [
  {
    v: "V1",
    name: "LANGLOK",
    url: "langlok.netlify.app",
    note: "The first brief: a silver can on a light page.",
    image: v1Shot,
    alt: "LANGLOK website, version 1: a silver can on a light page beside “Drink only what the sky gives.”",
  },
  {
    v: "V2",
    name: "Sprénia",
    url: "sprenia.com",
    note: "The company became Sprénia, and the site moved into a rainforest stream.",
    video: v2Video,
    poster: v2Poster,
    alt: "Sprénia website, version 2: a white can on a mossy rock in a rainforest stream.",
  },
  {
    v: "V3",
    name: "Sprénia",
    url: "sprenia.com",
    note: "New packaging: the can turned blue.",
    video: v3Video,
    poster: v3Poster,
    alt: "Sprénia website, version 3: the blue can on the same rock.",
  },
  {
    v: "V3",
    name: "Inside",
    url: "sprenia.com/configure",
    note: "Can and bottle in 3D, and a client’s own logo on the can.",
    video: tourVideo,
    poster: tourPoster,
    alt: "Inside version 3: the can and the bottle, then the configurator putting a logo on the can.",
  },
];

const META = [
  ["Client", "Sprénia, formerly LANGLOK"],
  ["Year", "2026"],
  ["Stack", "React · Three.js · GSAP · Lenis"],
];

/**
 * The Sprénia case, as a case study: on the left what it is and the four steps of its
 * story, on the right the site itself in a browser window. On wide screens with motion on,
 * the case holds while you scroll and each step takes over the window in turn (the bar of
 * the step in hand fills as you go; click a step to go to it). Elsewhere, the steps are
 * tabs.
 */
export default function SpreniaCase() {
  const reduced = useReduced();
  const rootRef = useRef(null);
  const barsRef = useRef([]);
  const stRef = useRef(null);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "100px 0px" });
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const root = rootRef.current;
      root.classList.add("is-pinned");
      const apply = (p) => {
        const at = Math.min(BEATS.length - 1, Math.floor(p * BEATS.length * 0.999));
        setActive(at);
        barsRef.current.forEach((el, i) => {
          if (el) el.style.transform = `scaleX(${Math.min(1, Math.max(0, p * BEATS.length - i)).toFixed(3)})`;
        });
      };
      const raf = requestAnimationFrame(() => {
        stRef.current = ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: () => `+=${window.innerHeight}`, // one screen of scroll for the four steps
          pin: true,
          refreshPriority: 5, // made late (after the pins further down): measured before them
          invalidateOnRefresh: true,
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => apply(self.progress),
        });
      });
      return () => {
        cancelAnimationFrame(raf);
        stRef.current?.kill();
        stRef.current = null;
        root.classList.remove("is-pinned");
        barsRef.current.forEach((el) => el && (el.style.transform = ""));
      };
    });
    return () => mm.revert();
  }, [reduced]);

  // a step: travel to it while the case holds, otherwise just show it
  const go = (i) => {
    const st = stRef.current;
    if (st) scrollToY(st.start + ((i + 0.5) / BEATS.length) * (st.end - st.start));
    else setActive(i);
  };

  const b = BEATS[active];

  return (
    <article className="cs" ref={rootRef} aria-labelledby="case-title">
      <div className="cs__side">
        <span className="cs__eyebrow">Case 01 · Client work at Fin Projukti</span>
        <h3 className="cs__title" id="case-title">
          LANGLOK <span className="cs__arrow" aria-hidden="true">→</span>
          <span className="sr-only"> became </span>
          <em>Sprénia</em>
        </h3>
        <p className="cs__lede">
          A premium canned-water brand. One client, three versions: the site changed each time the brief did.
        </p>
        <dl className="cs__meta">
          {META.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        <ol className="cs__steps">
          {BEATS.map((s, i) => (
            <li key={`${s.v}-${s.name}`} className={i === active ? "is-on" : i < active ? "is-past" : ""}>
              <button type="button" onClick={() => go(i)} aria-pressed={i === active}>
                <span className="cs__bar" aria-hidden="true">
                  <i ref={(el) => (barsRef.current[i] = el)} />
                </span>
                <span className="cs__v">{s.v}</span>
                <span className="cs__name">{s.name}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="cs__note" aria-live="polite">
          <span key={active}>{b.note}</span>
        </p>

        <div className="cs__links">
          <a className="btn" href="https://sprenia.com" target="_blank" rel="noopener noreferrer">
            Live site <ArrowUpRight size={16} />
          </a>
          <a className="btn ghost" href="https://langlok.netlify.app" target="_blank" rel="noopener noreferrer">
            Version 1
          </a>
        </div>
      </div>

      <div className="cs__stage">
        <div className="cs__window">
          <div className="cs__chrome" aria-hidden="true">
            <i />
            <i />
            <i />
            <span className="cs__url" key={b.url}>
              {b.url}
            </span>
          </div>
          <div className="cs__screen">
            {BEATS.map((s, i) => (
              <figure key={`${s.v}-${s.name}`} className={`cs-shot ${i === active ? "is-on" : ""} ${i < active ? "is-past" : ""}`}>
                {s.video ? (
                  <Clip src={s.video} poster={s.poster} label={s.alt} play={!reduced && inView && i === active} controls={reduced} />
                ) : (
                  <img src={s.image} alt={s.alt} loading="lazy" decoding="async" />
                )}
              </figure>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
