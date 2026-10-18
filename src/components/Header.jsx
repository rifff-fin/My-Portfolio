import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { FaBars, FaTimes } from "react-icons/fa";
import FinMark from "./FinMark";
import { scrollToSection } from "../utils/scrollHelper";
import { setMotion, useReduced } from "../lib/motionPref";
import "../styles/header.css";

const menuItems = [
  { label: "About", section: "about" },
  { label: "Fin Projukti", section: "fin-projukti", accent: true },
  { label: "Timeline", section: "timeline" },
  { label: "Skills", section: "skills" },
  { label: "Projects", section: "projects" },
  { label: "Achievements", section: "achievements" },
  { label: "Contact", section: "contact" },
];

/** Turns animations on or off for this site (overrides the OS "reduce motion" setting). */
function MotionSwitch() {
  const reduced = useReduced();
  return (
    <button
      type="button"
      className={`motion-switch ${reduced ? "" : "is-on"}`}
      onClick={() => setMotion(reduced)}
      aria-pressed={!reduced}
      title={reduced ? "Animations are off. Click to turn them on." : "Animations are on. Click to turn them off."}
    >
      <span className="motion-switch__track" aria-hidden="true">
        <span className="motion-switch__thumb" />
      </span>
      <span className="motion-switch__label">Motion</span>
    </button>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("hero");
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    if (y > 240 && y > prev + 2 && !open) setHidden(true);
    else if (y < prev - 2 || y <= 240) setHidden(false);
  });

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && setActive(en.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id) => {
    scrollToSection(id);
    setOpen(false);
  };

  return (
    <motion.header
      className={`header ${scrolled ? "is-scrolled" : ""}`}
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: hidden ? -80 : 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <button className="logo" onClick={() => go("hero")} aria-label="Back to top">
        <FinMark className="logo-mark" />
        <span className="logo-text">
          Fin<span className="logo-dot">.</span>
        </span>
      </button>

      <nav className="nav-desktop" aria-label="Sections">
        {menuItems.map((item) => (
          <button
            key={item.section}
            className={`nav-link ${active === item.section ? "is-active" : ""} ${item.accent ? "is-accent" : ""}`}
            onClick={() => go(item.section)}
          >
            {item.label}
            {active === item.section && (
              <motion.span
                className="nav-link__line"
                layoutId="nav-line"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
          </button>
        ))}
      </nav>

      <div className="header-tools">
        <MotionSwitch />
        <button
          className="hamburger"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <FaTimes size={22} /> : <FaBars size={22} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            className="nav-mobile"
            aria-label="Sections"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {menuItems.map((item, i) => (
              <motion.button
                key={item.section}
                className={`${active === item.section ? "is-active" : ""} ${item.accent ? "is-accent" : ""}`}
                onClick={() => go(item.section)}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.03 * i, duration: 0.25 }}
              >
                {item.accent && <FinMark className="nav-link__mark" />}
                {item.label}
              </motion.button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
