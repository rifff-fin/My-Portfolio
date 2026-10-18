import React from "react";
import { Reveal, SplitText, Stagger, StaggerItem } from "./motion";
import "../styles/skills.css";

/*
 * From the CV (cv_gg.pdf, Oct 2026): Frontend, Backend, Databases, AI/ML, Tools.
 * Automation, Hardware and Creative come from the earlier CV and the projects on this page.
 */
const groups = [
  {
    label: "Frontend",
    items: ["React", "TypeScript", "JavaScript", "HTML / CSS", "Responsive design", "Framer Motion", "GSAP", "Three.js"],
  },
  { label: "Backend", items: ["Node.js", "Express", "Python", "REST APIs", "Socket.IO"] },
  { label: "Databases", items: ["MongoDB", "MySQL"] },
  {
    label: "AI / ML",
    items: ["PyTorch", "PyTorch Geometric", "Hugging Face Transformers", "Scikit-learn", "Pandas", "CNNs, GNNs, contrastive learning"],
  },
  { label: "Automation", items: ["n8n", "Selenium", "BeautifulSoup", "Web scraping", "Bots"] },
  { label: "Tools", items: ["Git / GitHub", "Cloudinary", "RBAC", "Docker", "Linux", "Postman", "Cisco Packet Tracer"] },
  { label: "Hardware", items: ["Arduino", "ESP32", "NFC (NTAG215)", "Sensors"] },
  { label: "Creative", items: ["Premiere Pro", "Photoshop", "CapCut"] },
];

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
