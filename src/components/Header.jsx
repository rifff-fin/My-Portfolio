import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FolderOpen, Gamepad2, House, Layers, Mail, Route, Sparkles, Trophy, Tv, UserRound } from "lucide-react";
import FinMark from "./FinMark";
import { CHAPTERS, chapterNo } from "../data/chapters";
import { scrollToSection } from "../lib/smoothScroll";
import { setMotion, useReduced } from "../lib/motionPref";
import "../styles/header.css";

const FinIcon = (props) => <FinMark {...props} className="dock__fin" />;
const ICONS = {
  about: UserRound,
  "fin-projukti": FinIcon,
  timeline: Route,
  skills: Layers,
  projects: FolderOpen,
  achievements: Trophy,
  contact: Mail,
};
const ITEMS = [
  { id: "hero", n: "00", label: "Start", Icon: House, home: true },
  { id: "showreel", n: "On air", label: "Showreel", Icon: Tv },
  ...CHAPTERS.map((c, i) => ({ ...c, n: chapterNo(i), Icon: ICONS[c.id] })),
];

/**
 * The navigation, as a dock (after refined.framer.website): one round button per stop, a
 * light under the one you are at, its name on hover. At the end: play the site as a game
 * with Riff, and the switch for motion.
 */
export default function Header({ onPlay }) {
  const reduced = useReduced();
  const [active, setActive] = useState("hero");

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && setActive(en.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <motion.nav
      className="dock"
      aria-label="Sections"
      initial={{ y: -70, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
    >
      {ITEMS.map(({ id, n, label, Icon, home }) => (
        <button
          key={id}
          type="button"
          className={`dock__btn ${active === id ? "is-active" : ""} ${home ? "is-home" : ""}`}
          onClick={() => scrollToSection(id)}
          aria-label={`${n} ${label}`}
          aria-current={active === id ? "location" : undefined}
        >
          {active === id && (
            <motion.span className="dock__light" layoutId="dock-light" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
          )}
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
          <span className="dock__tip" aria-hidden="true">
            <b>{n}</b> {label}
          </span>
        </button>
      ))}

      <span className="dock__sep" aria-hidden="true" />

      {onPlay && (
        <button type="button" className="dock__btn dock__btn--play" onClick={onPlay} aria-label="Explore as a game, with Riff">
          <Gamepad2 size={18} strokeWidth={1.8} aria-hidden="true" />
          <span className="dock__tip" aria-hidden="true">
            Play as Riff
          </span>
        </button>
      )}
      <button
        type="button"
        className={`dock__btn dock__btn--motion ${reduced ? "" : "is-on"}`}
        onClick={() => setMotion(reduced)}
        aria-pressed={!reduced}
        aria-label={reduced ? "Animations are off. Turn them on." : "Animations are on. Turn them off."}
      >
        <Sparkles size={18} strokeWidth={1.8} aria-hidden="true" />
        <span className="dock__tip" aria-hidden="true">
          Motion {reduced ? "off" : "on"}
        </span>
      </button>
    </motion.nav>
  );
}
