import React, { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Clip from "./Clip";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import v1Shot from "../assets/projects/langlok.jpg";
import v2Video from "../assets/work/sprenia-v2.mp4";
import v2Poster from "../assets/work/sprenia-v2.webp";
import v3Video from "../assets/work/sprenia-v3.mp4";
import v3Poster from "../assets/work/sprenia-v3.webp";
import tourVideo from "../assets/work/sprenia-v3-tour.mp4";
import tourPoster from "../assets/work/sprenia-v3-tour.webp";

/*
 * One client, three versions of the site: LANGLOK (v1), renamed Sprénia (v2, as shown on
 * finprojukti.tech), then the new blue packaging (v3), and a look inside v3.
 */
const BEATS = [
  {
    v: "V1",
    name: "LANGLOK",
    note: "The first brief: a silver can on a light page.",
    image: v1Shot,
    alt: "LANGLOK website, version 1: a silver can on a light page beside “Drink only what the sky gives.”",
  },
  {
    v: "V2",
    name: "Sprénia",
    note: "The company became Sprénia, and the site moved into a rainforest stream.",
    video: v2Video,
    poster: v2Poster,
    alt: "Sprénia website, version 2: a white can on a mossy rock in a rainforest stream.",
  },
  {
    v: "V3",
    name: "Sprénia",
    note: "New packaging: the can turned blue.",
    video: v3Video,
    poster: v3Poster,
    alt: "Sprénia website, version 3: the blue can on the same rock.",
  },
  {
    v: "V3",
    name: "Inside",
    note: "Can and bottle in 3D, and a client’s own logo on the can.",
    video: tourVideo,
    poster: tourPoster,
    alt: "Inside version 3: the can and the bottle, then the configurator putting a logo on the can.",
  },
];

// where each change happens in the pinned scroll: two wipes, then the push into v3
const SEGMENTS = [
  [0.05, 0.31],
  [0.37, 0.63],
  [0.69, 0.95],
];
// the timeline under the frame: each beat's segment runs from one change's midpoint to the next
const MARKS = [0, ...SEGMENTS.map(([a, b]) => (a + b) / 2), 1];
const smooth = (u) => u * u * (3 - 2 * u);
const along = (p, [a, b]) => smooth(Math.min(1, Math.max(0, (p - a) / (b - a))));

/**
 * The Sprénia case. On wide screens with motion on, the block pins and scrolling plays the
 * story in one frame: each version wipes over the last from the right, then the walk through
 * v3 slides in. Elsewhere the four frames sit in a row you swipe.
 */
export default function SpreniaCase() {
  const reduced = useReduced();
  const rootRef = useRef(null);
  const beatsRef = useRef([]);
  const wipeRef = useRef(null);
  const stepsRef = useRef(null);
  const inView = useInView(rootRef, { margin: "120px 0px" });
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(0b1111); // which frames show, one bit per beat
  const [wipeLabel, setWipeLabel] = useState("V2");

  useEffect(() => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const root = rootRef.current;
      const [, v2, v3, tour] = beatsRef.current;
      const wipe = wipeRef.current;
      const steps = [...stepsRef.current.children];
      root.classList.add("is-pinned"); // before the pin measures the layout
      setPinned(true);

      const apply = (p) => {
        const [a, b, c] = SEGMENTS.map((s) => along(p, s));
        v2.style.clipPath = `inset(0 0 0 ${(1 - a) * 100}%)`;
        v3.style.clipPath = `inset(0 0 0 ${(1 - b) * 100}%)`;
        v3.style.transform = `translate3d(${-c * 30}%, 0, 0)`;
        tour.style.transform = `translate3d(${(1 - c) * 100}%, 0, 0)`;

        const wiping = a > 0 && a < 1 ? 1 - a : b > 0 && b < 1 ? 1 - b : null;
        wipe.style.opacity = wiping === null ? "0" : "1";
        if (wiping !== null) wipe.style.transform = `translate3d(${wiping * 100}%, 0, 0)`;
        setWipeLabel(a < 1 ? "V2" : "V3");
        steps.forEach((el, i) => {
          const fill = Math.min(1, Math.max(0, (p - MARKS[i]) / (MARKS[i + 1] - MARKS[i])));
          el.style.setProperty("--fill", fill.toFixed(3));
        });

        setActive(c > 0.5 ? 3 : b > 0.5 ? 2 : a > 0.5 ? 1 : 0);
        setVisible((b < 1 ? 1 : 0) | (a > 0 && b < 1 ? 2 : 0) | (b > 0 && c < 1 ? 4 : 0) | (c > 0 ? 8 : 0));
      };

      requestAnimationFrame(() => apply(0));
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${window.innerHeight * 1.5}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => apply(self.progress),
        onRefresh: (self) => apply(self.progress),
      });

      return () => {
        steps.forEach((el) => el.style.removeProperty("--fill"));
        [v2, v3, tour].forEach((el) => {
          el.style.clipPath = "";
          el.style.transform = "";
        });
        root.classList.remove("is-pinned");
        setPinned(false);
        setVisible(0b1111);
      };
    });
    return () => mm.revert();
  }, [reduced]);

  return (
    <article className="case" ref={rootRef} aria-labelledby="case-title">
      <header className="case__head">
        <div>
          <span className="case__eyebrow">Case 01 · Client work at Fin Projukti · 2026</span>
          <h3 className="case__title" id="case-title">
            LANGLOK <span className="case__arrow" aria-hidden="true">→</span>
            <span className="sr-only"> became </span>
            <em>Sprénia</em>
          </h3>
        </div>
        <div>
          <p className="case__lede">
            One client, three versions: the site changed each time the company’s brief did.
          </p>
          <div className="case__links">
            <a href="https://sprenia.com" target="_blank" rel="noopener noreferrer">
              Live site <ArrowUpRight size={13} />
            </a>
            <a href="https://langlok.netlify.app" target="_blank" rel="noopener noreferrer">
              V1 <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </header>

      <div className="case__stage">
        <div className="case__frame">
          {BEATS.map((b, i) => (
            <figure className="case-beat" key={`${b.v}-${b.name}`} ref={(el) => (beatsRef.current[i] = el)}>
              <span className="case-beat__media">
                {b.video ? (
                  <Clip
                    src={b.video}
                    poster={b.poster}
                    label={b.alt}
                    play={!reduced && inView && Boolean(visible & (1 << i))}
                    controls={reduced}
                  />
                ) : (
                  <img src={b.image} alt={b.alt} loading="lazy" decoding="async" />
                )}
              </span>
              <figcaption>
                <span className="case-beat__v">
                  {b.v} · {b.name}
                </span>
                {b.note}
              </figcaption>
            </figure>
          ))}
          <div className="case__wipe" ref={wipeRef} aria-hidden="true">
            <span>{wipeLabel}</span>
          </div>
        </div>
      </div>

      {/* pinned only: a timeline of the four beats, and the note for the one on screen */}
      <ol className="case__steps" ref={stepsRef} aria-hidden={!pinned}>
        {BEATS.map((b, i) => (
          <li
            key={`${b.v}-${b.name}`}
            className={`case-step ${i === active ? "is-active" : ""} ${i < active ? "is-past" : ""}`}
          >
            <span className="case-step__v">{b.v}</span> {b.name}
          </li>
        ))}
      </ol>
      <p className="case__note" aria-hidden={!pinned}>
        <motion.span
          key={active}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          {BEATS[active].note}
        </motion.span>
      </p>
    </article>
  );
}
