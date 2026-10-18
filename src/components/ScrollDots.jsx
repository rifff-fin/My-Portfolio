import React, { useEffect, useState } from "react";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/scrolldots.css";

const SECTIONS = [
  ["hero", "Home"],
  ["about", "About"],
  ["fin-projukti", "Fin Projukti"],
  ["timeline", "Timeline"],
  ["skills", "Skills"],
  ["projects", "Projects"],
  ["achievements", "Achievements"],
  ["contact", "Contact"],
];

export default function ScrollDots() {
  const [active, setActive] = useState("hero");

  useEffect(() => {
    // a section counts as current while it crosses the middle of the screen
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && setActive(en.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    SECTIONS.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="scroll-dots" aria-label="Jump to section">
      {SECTIONS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={`dot ${active === id ? "active" : ""}`}
          onClick={() => scrollToSection(id)}
          aria-label={label}
          aria-current={active === id ? "true" : undefined}
          title={label}
        />
      ))}
    </nav>
  );
}
