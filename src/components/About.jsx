import React from "react";
import { Reveal, SplitText, Stagger, StaggerItem } from "./motion";
import "../styles/about.css";

/* From the CV (Abdullah-Al-Rifat-CV.pdf, Nov 2026). */
const FACTS = [
  ["Based", "Dhaka, Bangladesh"],
  ["Studying", "B.Sc. CSE, BRAC University · final semester"],
  ["Running", "Fin Projukti · since 2023"],
  ["Available", "Full-time from January 2027"],
];

/** Who Rifat is, said once and plainly: one statement, one line under it, four facts. */
export default function About() {
  return (
    <div className="ab">
      <div className="ab__head">
        <SplitText text="About *me*" />
      </div>

      <div className="ab__body">
        <Reveal as="p" className="ab__statement">
          I’m Abdullah Al Rifat, a full-stack developer who builds web products end to end: <em>the interface</em>,{" "}
          <em>the server</em>, and lately <em>the AI</em> inside them.
        </Reveal>
        <Reveal as="p" className="ab__note" delay={0.12}>
          I run Fin Projukti, a one-person web &amp; AI studio: 20+ websites shipped for local and international
          clients since 2023.
        </Reveal>
      </div>

      <Stagger as="dl" className="ab__facts" gap={0.08}>
        {FACTS.map(([k, v]) => (
          <StaggerItem key={k} className="ab__fact">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}
