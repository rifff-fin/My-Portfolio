import React from "react";
import { Reveal, SplitText, Stagger, StaggerItem } from "./motion";
import "../styles/about.css";

/*
 * From the CV (Abdullah-Al-Rifat-CV.pdf, Nov 2026). Only what the page has not said yet: where
 * he is, when he is free and the studio are in the hero and the Fin Projukti section.
 */
const FACTS = [
  ["Studying", "B.Sc. CSE, BRAC University · final semester"],
  ["Stack", "React · Node.js · MongoDB · PyTorch"],
];

/** How Rifat works, said once and plainly: one statement and two facts. */
export default function About() {
  return (
    <div className="ab">
      <div className="ab__head">
        <SplitText text="About *me*" />
      </div>

      <div className="ab__body">
        <Reveal as="p" className="ab__statement">
          I like owning the whole thing: <em>the interface</em>, <em>the server</em>, and lately <em>the AI</em> inside them.
        </Reveal>

        <Stagger as="dl" className="ab__facts" gap={0.08}>
          {FACTS.map(([k, v]) => (
            <StaggerItem key={k} className="ab__fact">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </div>
  );
}
