import React, { useEffect, useMemo, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { onStripProgress, useStripActive } from "../lib/strip";
import { SplitText } from "./motion";
import "../styles/tva.css";

/* From the CV (cv_gg.pdf, Oct 2026) and the earlier CV for Artographica and the founding year. */
const events = [
  {
    year: "2016",
    type: "Award",
    title: "National Science Fair champion",
    desc: "National Champion at the Bangladesh Science Fair, and champion of the Creative Talent Hunt.",
  },
  {
    year: "2019 – 20",
    type: "Award",
    title: "Physics Olympiad champion",
    desc: "Champion of the Physics Olympiad (2019), and State/Divisional Science Fair and Creative Talent Hunt champion in 2019 and 2020.",
  },
  {
    year: "2022",
    type: "Education",
    title: "B.Sc. CSE at BRAC University",
    desc: "Computer Science & Engineering: data structures, algorithms, web development and databases.",
  },
  {
    year: "2022 – 23",
    type: "Work",
    title: "Artographica",
    desc: "Social media and video editing for a video editing agency, then built and deployed its website.",
    link: { label: "artographica.com", href: "https://artographica.com" },
  },
  {
    year: "2023",
    type: "Founder",
    title: "Founded Fin Projukti",
    desc: "My one-person web & AI studio in Dhaka, building websites, stores and automations since 2023.",
    link: { label: "finprojukti.tech", href: "https://finprojukti.tech" },
  },
  {
    year: "2025",
    type: "Projects",
    title: "Full-stack products",
    desc: "KAAJ KAAM, a MERN job portal with real-time calls and screen sharing over Socket.IO, and ThesisFlow, a thesis system with role-based access.",
  },
  {
    year: "2026",
    type: "Research",
    title: "Multimodal music AI",
    desc: "GraphSAGE audio graphs fused with DistilBERT text through cross-attention, and an InfoNCE audio–caption retriever on MusicCaps.",
  },
  {
    year: "Dec 2026",
    type: "Next",
    title: "Graduating",
    desc: "B.Sc. in CSE at BRAC University, expected December 2026. Available full-time from January 2027.",
  },
];

/**
 * The journey as a time path, after the "sacred timeline" on the TVA's screens: one amber line
 * through the middle of the window, as wide as the window and more. Each milestone branches off
 * it to its card, above and below in turn; the founding of Fin Projukti is marked as a nexus
 * event. On desktop with motion on it rides in the film strip (Strip.jsx): scrolling travels the
 * line, the part you have passed glows, a bright "now" leads the way. On phones the path runs
 * down the page instead: the milestones one under the other beside the line, which fills as
 * you scroll and lights each one as you reach it.
 */
const STEP = 300; // px between milestones on the line
const LEAD = 260; // px of line before the first milestone and after the last

export default function Timeline() {
  const reduced = useReduced();
  const inStrip = useStripActive();
  const railRef = useRef(null);
  const trackRef = useRef(null);
  const litRef = useRef(null);
  const headRef = useRef(null);
  const downRef = useRef(null);
  const width = LEAD * 2 + STEP * (events.length - 1);
  const xAt = (i) => LEAD + i * STEP;
  // the line itself: a gentle wave, the way the timeline drifts on the screens
  const wave = (x) => Math.sin(x / 210) * 6;
  const line = (off = 0, phase = 0) => {
    let s = `M 0 ${60 + off + Math.sin(phase) * 6}`;
    for (let x = 20; x <= width; x += 20) s += ` L ${x} ${(60 + off + Math.sin(x / 210 + phase) * 6).toFixed(1)}`;
    return s;
  };
  const d = line();
  // the timeline branches: forward in time, up and down, some forking again, a few pruned
  const branches = useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const list = [];
    for (let k = 0; k < 72; k++) {
      const x0 = LEAD + rnd() * (width - LEAD - 120); // nothing branches before the first milestone (2016)
      const y0 = 60 + Math.sin(x0 / 210) * 6;
      const dir = rnd() < 0.5 ? -1 : 1;
      const L = 140 + rnd() * 360;
      const h = (40 + rnd() * 190) * dir;
      const red = rnd() < 0.14;
      const pruned = rnd() < 0.18;
      const path = `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${(x0 + L * 0.35).toFixed(1)} ${y0.toFixed(1)}, ${(x0 + L * 0.5).toFixed(1)} ${(y0 + h * 0.75).toFixed(1)}, ${(x0 + L).toFixed(1)} ${(y0 + h).toFixed(1)}`;
      const sub = rnd() < 0.45
        ? (() => {
            const sx = x0 + L * (0.55 + rnd() * 0.25);
            const sy = y0 + h * 0.85;
            const L2 = 80 + rnd() * 200;
            const h2 = (20 + rnd() * 90) * dir;
            return `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${(sx + L2 * 0.4).toFixed(1)} ${sy.toFixed(1)}, ${(sx + L2 * 0.6).toFixed(1)} ${(sy + h2).toFixed(1)}, ${(sx + L2).toFixed(1)} ${(sy + h2).toFixed(1)}`;
          })()
        : null;
      list.push({ x0, path, sub, end: [x0 + L, y0 + h], red, pruned, w: 0.6 + rnd() * 0.9, o: 0.22 + rnd() * 0.4 });
    }
    return list.sort((a, b) => a.x0 - b.x0);
  }, [width]);
  const branchRefs = useRef([]);

  useEffect(() => {
    const rail = railRef.current;
    const track = trackRef.current;
    const lit = litRef.current;
    const head = headRef.current;
    const setProgress = (p) => {
      lit.style.strokeDashoffset = String(width * (1 - p));
      const x = width * p;
      head.setAttribute("transform", `translate(${x} ${60 + wave(x)})`);
      // a branch grows out once "now" has passed the point it splits from
      branchRefs.current.forEach((el, i) => el?.classList.toggle("is-on", branches[i].x0 < x));
    };
    if (reduced) {
      rail.classList.add("is-swipe");
      setProgress(1);
      return undefined;
    }
    if (inStrip) {
      // the strip moves the line; it only tells us how far along we are
      rail.classList.remove("is-swipe");
      setProgress(0);
      return onStripProgress("timeline", setProgress);
    }
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      rail.classList.remove("is-swipe");
      const distance = () => Math.max(0, track.scrollWidth - rail.clientWidth);
      setProgress(0.04);
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: rail.parentElement,
          start: "top top",
          end: () => `+=${distance() * 1.1}`,
          pin: rail.parentElement,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => setProgress(0.04 + self.progress * 0.96),
        },
      });
    });
    mm.add("(max-width: 899px)", () => {
      rail.classList.add("is-swipe");
      setProgress(1);
    });
    return () => mm.revert();
  }, [reduced, width, branches, inStrip]);

  // phones: the line down the page fills to just under the middle of the screen
  useEffect(() => {
    const ol = downRef.current;
    if (!ol) return undefined;
    const mq = window.matchMedia("(max-width: 899px)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = ol.getBoundingClientRect();
      const mid = window.innerHeight * 0.62;
      ol.style.setProperty("--lit", Math.min(1, Math.max(0, (mid - r.top) / r.height)).toFixed(3));
      ol.querySelectorAll(".tva-down__ev").forEach((li) => li.classList.toggle("is-lit", li.getBoundingClientRect().top + 10 < mid));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const attach = () => {
      window.removeEventListener("scroll", onScroll);
      if (mq.matches) {
        window.addEventListener("scroll", onScroll, { passive: true });
        update();
      }
    };
    attach();
    mq.addEventListener("change", attach);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", attach);
    };
  }, []);

  return (
    <div className="timeline-wrap-new tva">
      <div className="tva__pin">
        <div className="timeline-header tva__head">
          <SplitText text="Career *journey*" className="timeline-title" />
          <div className="tva__readout" aria-hidden="true">
            <span>Timeline · 2016 — 2026</span>
            <span>
              <i /> Milestones: {events.length}
            </span>
            <span>Nexus: 2023</span>
          </div>
        </div>

        <div className="tva__rail" ref={railRef}>
          <div className="tva__track" ref={trackRef} style={{ width }} data-line>
            <svg className="tva__line" viewBox={`0 0 ${width} 120`} width={width} height="120" aria-hidden="true">
              {/* the time scale */}
              {Array.from({ length: Math.floor(width / 30) }, (_, k) => (
                <line key={k} x1={k * 30} x2={k * 30} y1={60 + wave(k * 30) - (k % 5 ? 4 : 9)} y2={60 + wave(k * 30) + (k % 5 ? 4 : 9)} className="tva__tick" />
              ))}
              <path d={d} className="tva__glow" />
              {/* the line is a bundle of strands */}
              <path d={line(-4, 0.9)} className="tva__strand" />
              <path d={line(3.5, 1.7)} className="tva__strand" />
              <path d={line(-1.5, 2.6)} className="tva__strand" />
              <g className="tva__branches">
                {branches.map((b, i) => (
                  <g
                    key={i}
                    ref={(el) => (branchRefs.current[i] = el)}
                    className={`tva-br ${b.red ? "is-red" : ""} ${b.pruned ? "is-pruned" : ""}`}
                    style={{ "--w": b.w, "--o": b.o, "--delay": `${(i % 7) * 0.08}s` }}
                  >
                    <path d={b.path} pathLength="1" />
                    {b.sub && <path d={b.sub} pathLength="1" className="tva-br__sub" />}
                    {b.pruned && <circle cx={b.end[0]} cy={b.end[1]} r="2.6" />}
                  </g>
                ))}
              </g>
              <path d={d} className="tva__base" />
              <path d={d} className="tva__lit" ref={litRef} style={{ strokeDasharray: width, strokeDashoffset: width }} />
              <path d={d} className="tva__flow" />
              {/* each milestone branches off the line toward its card */}
              {events.map((e, i) => {
                const x = xAt(i);
                const y = 60 + wave(x);
                const up = i % 2 === 0;
                const end = up ? 0 : 120;
                return (
                  <path
                    key={e.title}
                    className={`tva__branch ${e.type === "Founder" ? "is-nexus" : ""}`}
                    d={`M ${x - 46} ${y} C ${x - 10} ${y}, ${x} ${(y + end) / 2}, ${x} ${end}`}
                  />
                );
              })}
              <g ref={headRef} className="tva__now">
                <circle r="16" className="tva__now-halo" />
                <circle r="5" className="tva__now-core" />
              </g>
            </svg>

            <ol className="tva__events">
              {events.map((e, i) => {
                const up = i % 2 === 0;
                return (
                  <li
                    key={e.title}
                    className={`tva-ev ${up ? "is-up" : "is-down"} ${e.type === "Founder" ? "is-nexus" : ""}`}
                    style={{ left: xAt(i) }}
                  >
                    <span className="tva-ev__node" aria-hidden="true" />
                    <div className="tva-ev__card">
                      <span className="tva-ev__type">
                        <b>{e.year}</b> {e.type === "Founder" ? "Nexus · " : ""}
                        {e.type}
                      </span>
                      <h3>{e.title}</h3>
                      <p>{e.desc}</p>
                      {e.link && (
                        <a href={e.link.href} target="_blank" rel="noopener noreferrer">
                          {e.link.label} <ArrowUpRight size={13} />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        {/* phones: the same path, down the page */}
        <ol className="tva-down" ref={downRef}>
          {events.map((e) => (
            <li key={e.title} className={`tva-down__ev ${e.type === "Founder" ? "is-nexus" : ""}`}>
              <span className="tva-down__node" aria-hidden="true" />
              <span className="tva-ev__type">
                <b>{e.year}</b> {e.type === "Founder" ? "Nexus · " : ""}
                {e.type}
              </span>
              <h3>{e.title}</h3>
              <p>{e.desc}</p>
              {e.link && (
                <a href={e.link.href} target="_blank" rel="noopener noreferrer">
                  {e.link.label} <ArrowUpRight size={13} />
                </a>
              )}
            </li>
          ))}
        </ol>

        <p className="tva__hint" aria-hidden="true">
          <span className="tva__hint--scroll">Keep scrolling to travel the line</span>
          <span className="tva__hint--swipe">Swipe along the line</span> →
        </p>
      </div>
    </div>
  );
}
