import React from "react";
import "../styles/about.css";
import { CountUp, Reveal, SplitText, Stagger, StaggerItem, TiltCard } from "./motion";
import { scrollToSection } from "../utils/scrollHelper";

/* From the CV (cv_gg.pdf, Oct 2026) and github.com/rifff-fin. */
const stats = [
  { value: "20+", label: "Websites delivered" },
  { value: "17", label: "Repositories on GitHub" },
  { value: "3x", label: "Divisional Science Fair champion" },
];

const expertise = [
  {
    title: "Full-stack development",
    desc: "MERN applications, built and deployed end to end.",
    items: ["React / TypeScript", "Node.js / Express", "MongoDB / MySQL", "Socket.IO"],
  },
  {
    title: "AI / ML research",
    desc: "Graph neural networks, Transformers and contrastive learning in Python.",
    items: ["PyTorch", "PyTorch Geometric", "Hugging Face", "Scikit-learn"],
  },
  {
    title: "Founder, Fin Projukti",
    desc: "Web solutions for clients, from the first sketch to deployment.",
    items: ["Websites & web apps", "n8n automation", "Fin NFC profiles"],
  },
];

export default function About() {
  return (
    <div className="about-wrap">
      <div className="about-card">
        <SplitText text="About *me*" />
        <Reveal as="p" className="lead" delay={0.1}>
          Full-stack developer · AI / ML · Founder, Fin Projukti
        </Reveal>
        <Reveal as="p" className="lead" delay={0.18}>
          A final-semester Computer Science &amp; Engineering student at BRAC University. I build and
          deploy MERN applications end to end, and apply AI/ML (CNNs, GNNs, Transformers,
          contrastive learning) with Python. I'm looking for a software or full-stack development role.
        </Reveal>
        <Reveal as="p" className="lead lead--founder" delay={0.26}>
          I'm also the founder of{" "}
          <a
            href="#fin-projukti"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("fin-projukti");
            }}
          >
            Fin Projukti
          </a>
          , a technology company delivering web solutions: I design and build its products end to
          end, from React and TypeScript front ends to back-end services and databases.
        </Reveal>

        {/* Stats Cards */}
        <Stagger className="stats-row" gap={0.1}>
          {stats.map((s) => (
            <StaggerItem key={s.label} className="stat-card">
              <h1>
                <CountUp value={s.value} />
              </h1>
              <p>{s.label}</p>
            </StaggerItem>
          ))}
        </Stagger>

        {/* Core Expertise */}
        <Reveal as="h3" className="expertise-title">
          Core Expertise Areas
        </Reveal>
        <Stagger className="expertise-grid" gap={0.12}>
          {expertise.map((card) => (
            <StaggerItem key={card.title}>
              <TiltCard className="expert-card" max={6}>
                <h4>{card.title}</h4>
                <p>{card.desc}</p>
                <ul>
                  {card.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </div>
  );
}
