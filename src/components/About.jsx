import React from "react";
import { Reveal, SplitText, Stagger, StaggerItem } from "./motion";
import FinProjukti from "./FinProjukti";
import "../styles/about.css";
import "../styles/finprojukti.css";

/*
 * From the CV (Abdullah-Al-Rifat-CV.pdf, Nov 2026). Only what the page has not said yet: where
 * he is and when he is free are in the hero.
 */
const FACTS = [
  ["Studying", "B.Sc. CSE, BRAC University · final semester"],
  ["Stack", "React · Node.js · MongoDB · PyTorch"],
];

/**
 * About me, on one page: how Rifat works (one statement, two facts), then his studio, Fin
 * Projukti (FinProjukti.jsx). In the film strip the page is wider than the screen and the
 * line from the TV runs through its middle: about him above it on the left, the studio below
 * it further right, so it reads left to right as it passes.
 */
export default function About() {
  return (
    <div className="am">
      <div className="am__top ab">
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

      <div className="am__bottom">
        <FinProjukti />
      </div>
    </div>
  );
}
