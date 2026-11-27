import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import SkillGlobe from "./SkillGlobe";
import { SKILL_COUNT, SKILL_GROUPS } from "../data/skills";
import "../styles/skills.css";

const EASE = [0.22, 1, 0.36, 1];

/**
 * Skills: the globe the line runs into, big and in the middle (every skill a point on it),
 * and the whole list behind one button: open it for the nine areas, each a label and its
 * tools as plain text. Esc, or a click anywhere else, closes it.
 */
export default function Skills() {
  const [open, setOpen] = useState(false);
  const dropRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => !dropRef.current?.contains(e.target) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div className="skills-container">
      <div className="skills-globe">
        <SkillGlobe groups={SKILL_GROUPS} />
      </div>

      <div className={`skills-drop ${open ? "is-open" : ""}`} ref={dropRef}>
        <button
          type="button"
          className="skills-drop__btn"
          aria-expanded={open}
          aria-controls="skills-list"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="skills-drop__title">
            My skills<span className="sq" aria-hidden="true" />
          </span>
          <span className="skills-drop__meta">
            {SKILL_COUNT} tools · {SKILL_GROUPS.length} areas
          </span>
          <ChevronDown size={18} className="skills-drop__chev" aria-hidden="true" />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              id="skills-list"
              className="skills-drop__panel"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98, transition: { duration: 0.18 } }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <p className="skills-intro">What I build with, from the front end to research.</p>
              <dl className="skill-grid">
                {SKILL_GROUPS.map((g) => (
                  <div key={g.label} className="skill-cell">
                    <dt>{g.label}</dt>
                    <dd>{g.items.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
