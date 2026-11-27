import React from "react";
import { Reveal, SplitText, Stagger, StaggerItem } from "./motion";
import SkillGlobe from "./SkillGlobe";
import { SKILL_GROUPS } from "../data/skills";
import "../styles/skills.css";

const groups = SKILL_GROUPS;

/** A spec sheet: one hairline row per area, a mono label left, the tools as tags. */
export default function Skills() {
  return (
    <div className="skills-container">
      <div className="skills-header">
        <SplitText text="My *skills*" className="skills-title" />
        <Reveal as="p" className="skills-intro" delay={0.1}>
          What I build with, from the front end to research.
        </Reveal>
      </div>

      <SkillGlobe groups={groups} />

      <Stagger as="dl" className="skill-sheet" gap={0.05}>
        {groups.map((g, i) => (
          <StaggerItem key={g.label} className="skill-row">
            <dt>
              <span className="skill-row__n">{String(i + 1).padStart(2, "0")}</span>
              {g.label}
            </dt>
            <dd>
              <ul>
                {g.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </dd>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}
