import React, { useEffect, useRef } from "react";
import { ArrowUpRight, Award, Briefcase, FlaskConical, Flag, GraduationCap, Rocket } from "lucide-react";
import { gsap } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { SplitText } from "./motion";
import "../styles/timeline.css";

/* From the CV (cv_gg.pdf, Oct 2026) and the earlier CV for Artographica and the founding year. */
const events = [
  {
    year: "2016",
    type: "Award",
    title: "National Science Fair champion",
    desc: "National Champion at the Bangladesh Science Fair, and champion of the Creative Talent Hunt.",
    icon: Award,
  },
  {
    year: "2019 – 20",
    type: "Award",
    title: "Physics Olympiad champion",
    desc: "Champion of the Physics Olympiad (2019), and State/Divisional Science Fair and Creative Talent Hunt champion in 2019 and 2020.",
    icon: Award,
  },
  {
    year: "2021",
    type: "Education",
    title: "HSC, result A+",
    desc: "Lions School and College, Saidpur. Science stream.",
    icon: GraduationCap,
  },
  {
    year: "2022",
    type: "Education",
    title: "B.Sc. CSE at BRAC University",
    desc: "Computer Science & Engineering: data structures, algorithms, web development and databases.",
    icon: GraduationCap,
  },
  {
    year: "2022 – 23",
    type: "Work",
    title: "Artographica",
    desc: "Social media and video editing for a video editing agency, then built and deployed its website.",
    icon: Briefcase,
    link: { label: "artographica.com", href: "https://artographica.com" },
  },
  {
    year: "2023",
    type: "Founder",
    title: "Founded Fin Projukti",
    desc: "A technology company delivering web solutions, built end to end: React and TypeScript front ends, back-end services and databases.",
    icon: Rocket,
    link: { label: "finprojukti.tech", href: "https://finprojukti.tech" },
  },
  {
    year: "2025",
    type: "Projects",
    title: "Full-stack products",
    desc: "KAAJ KAAM, a MERN job portal with real-time calls and screen sharing over Socket.IO, and ThesisFlow, a thesis system with role-based access.",
    icon: Briefcase,
  },
  {
    year: "2026",
    type: "Research",
    title: "Multimodal music AI",
    desc: "GraphSAGE audio graphs fused with DistilBERT text through cross-attention, and an InfoNCE audio–caption retriever on MusicCaps.",
    icon: FlaskConical,
  },
  {
    year: "Dec 2026",
    type: "Next",
    title: "Graduating",
    desc: "Final semester at BRAC University, and looking for a software or full-stack development role.",
    icon: Flag,
  },
];

/**
 * The journey as one rail. On desktop with motion on, the section pins and scrolling slides
 * the milestones sideways while an orange line fills (the finprojukti.tech / LANGLOK way).
 * On phones and with reduced motion it is a row you swipe.
 */
export default function Timeline() {
  const reduced = useReduced();
  const railRef = useRef(null);
  const trackRef = useRef(null);
  const fillRef = useRef(null);

  useEffect(() => {
    const rail = railRef.current;
    const track = trackRef.current;
    if (reduced) {
      rail.classList.add("is-swipe");
      return undefined;
    }
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      rail.classList.remove("is-swipe");
      const distance = () => Math.max(0, track.scrollWidth - rail.clientWidth);
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: rail.parentElement,
          start: "top 84px", // just under the fixed header
          end: () => `+=${distance()}`,
          pin: rail.parentElement,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (fillRef.current) fillRef.current.style.transform = `scaleX(${self.progress})`;
          },
        },
      });
    });
    mm.add("(max-width: 899px)", () => {
      rail.classList.add("is-swipe");
    });
    return () => mm.revert();
  }, [reduced]);

  return (
    <div className="timeline-wrap-new">
      <div className="timeline-pin">
        <div className="timeline-header">
          <SplitText text="Career *journey*" className="timeline-title" />
          <p className="timeline-subtitle">From science fairs to shipping products, 2016 to now.</p>
        </div>

        <div className="tl" ref={railRef}>
          <div className="tl-progress" aria-hidden="true">
            <span ref={fillRef} />
          </div>
          <ol className="tl-track" ref={trackRef}>
            {events.map((e) => {
              const Icon = e.icon;
              return (
                <li key={e.title} className={`tl-item ${e.type === "Founder" ? "is-founder" : ""}`}>
                  <span className="tl-year">{e.year}</span>
                  <span className="tl-node" aria-hidden="true">
                    <Icon />
                  </span>
                  <div className="tl-card">
                    <span className="tl-type">{e.type}</span>
                    <h3>{e.title}</h3>
                    <p>{e.desc}</p>
                    {e.link && (
                      <a className="tl-link" href={e.link.href} target="_blank" rel="noopener noreferrer">
                        {e.link.label} <ArrowUpRight size={13} />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="tl-hint" aria-hidden="true">
            <span className="tl-hint--scroll">Keep scrolling</span>
            <span className="tl-hint--swipe">Swipe</span> →
          </p>
        </div>
      </div>
    </div>
  );
}
