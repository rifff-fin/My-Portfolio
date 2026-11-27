import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Eye, Gamepad2 } from "lucide-react";
import { canWebGL } from "../utils/webgl";
import { TALL_QUERY } from "../riff/backdrop";
import landingWide from "../assets/gate/landing.webp";
import landingTall from "../assets/gate/landing-phone.webp";
import "../styles/gate.css";

const EASE = [0.22, 1, 0.36, 1];
const rise = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: 0.15 + i * 0.09 } }),
};

const NAV = [
  ["about", "About"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["timeline", "Journey"],
  ["achievements", "Achievements"],
];

/**
 * Before the journey: "Welcome to my portfolio website." over a night of low-poly hills with an orange glow
 * rising behind them (a picture for wide screens, one for phones), and Riff (a 3D robot,
 * riff/gateScene.js) standing on the hilltop in that light. Two ways in, and the visitor picks
 * one: explore like a game (or 1), or view the website normally (or 2).
 */
export default function Gate({ onChoose }) {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const copyRef = useRef(null);
  const choicesRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const gl = canWebGL();

  useEffect(() => {
    if (!gl) return undefined;
    let disposed = false;
    import("../riff/gateScene")
      .then(({ createGateScene }) => createGateScene(canvasRef.current))
      .then((s) => {
        if (disposed) return s.dispose();
        sceneRef.current = s;
        setReady(true);
      })
      .catch(() => {});
    const onMove = (e) => {
      sceneRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      disposed = true;
      window.removeEventListener("pointermove", onMove);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [gl]);

  // tell the stage where the text ends, so Riff stands below it
  useEffect(() => {
    if (!ready) return undefined;
    const measure = () => {
      const c = copyRef.current;
      const b = choicesRef.current;
      if (c && b) sceneRef.current?.setRoom(c.offsetTop + b.offsetTop + b.offsetHeight);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [ready]);

  const choose = (choice, section) => {
    if (leaving) return;
    setLeaving(choice);
    sceneRef.current?.setMood(choice === "game" ? "go-game" : "go-site");
    setTimeout(() => onChoose(choice, section), choice === "game" ? 700 : 420);
  };

  // 1 and 2 on the keyboard pick the same two ways in
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "1") choose("game");
      else if (e.key === "2") choose("site");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const mood = (m) => () => sceneRef.current?.setMood(m);

  return (
    <motion.div
      className={`gate ${ready ? "is-ready" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      exit={{ opacity: 0, transition: { duration: 0.6, ease: EASE } }}
    >
      {/* the night and its glow */}
      <picture className="gate__bg" aria-hidden="true">
        <source media={TALL_QUERY} srcSet={landingTall} />
        <img src={landingWide} alt="" />
      </picture>
      <canvas ref={canvasRef} className="gate__gl" aria-hidden="true" />

      {/* ---------- the bar ---------- */}
      <header className="gate__bar">
        <button type="button" className="gate__brand" onClick={() => choose("site")} aria-label="Abdullah Al Rifat: view the website">
          <span className="gate__mono" aria-hidden="true">
            AR
          </span>
          <span className="gate__name">Abdullah Al Rifat</span>
        </button>
        <nav className="gate__nav" aria-label="Go straight to">
          {NAV.map(([id, label], i) => (
            <button key={id} type="button" onClick={() => choose("site", id)}>
              <span>{String(i + 1).padStart(2, "0")}.</span> {label}
            </button>
          ))}
        </nav>
        <button type="button" className="gate__talk" onClick={() => choose("site", "contact")}>
          Let’s talk <ArrowRight size={15} aria-hidden="true" />
        </button>
      </header>

      {/* ---------- the way in ---------- */}
      <motion.div className="gate__copy" ref={copyRef} initial="hidden" animate="show">
        <motion.p className="gate__eyebrow" variants={rise} custom={0}>
          Hi, I’m Abdullah Al Rifat
        </motion.p>
        <motion.h1 className="gate__title" id="gate-title" variants={rise} custom={1}>
          Welcome to my <em>portfolio</em> website<span className="gate__dot">.</span>
        </motion.h1>
        <motion.div className="gate__choices" ref={choicesRef} variants={rise} custom={2}>
          <button
            type="button"
            className="gate__choice is-game"
            onClick={() => choose("game")}
            onPointerEnter={mood("game")}
            onFocus={mood("game")}
          >
            <Gamepad2 size={19} aria-hidden="true" /> Explore like a game <ArrowRight size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="gate__choice is-site"
            onClick={() => choose("site")}
            onPointerEnter={mood("site")}
            onFocus={mood("site")}
          >
            <Eye size={19} aria-hidden="true" /> View the website normally <ArrowRight size={17} aria-hidden="true" />
          </button>
        </motion.div>
      </motion.div>

    </motion.div>
  );
}
