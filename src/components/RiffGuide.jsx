import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gamepad2, X } from "lucide-react";
import { canWebGL } from "../utils/webgl";
import { useReduced } from "../lib/motionPref";
import "../styles/riffguide.css";

// what Riff points out, wherever you are on the page
const TIPS = {
  showreel: "Turn the dial to change the channel. Channel 01 is a TV ad: tap the speaker for sound.",
  about: "20+ websites so far, and research in AI. Scroll on, I’ll keep up.",
  "fin-projukti": "Keep scrolling: the logo climbs one step at a time.",
  timeline: "Keep scrolling: you’re travelling the time path. The red branch is the nexus.",
  skills: "Click any point on the globe to zoom into a skill. Then use ← →.",
  projects: "Watch the AI film with sound, and hover the index for previews.",
  achievements: "Hover a card with a certificate to see it.",
  contact: "Send Rifat a note. He’ll get back to you.",
  fin: "That’s the end of the road. Want to walk it as a game?",
};

/**
 * Riff in the corner of the regular view (riff/guideScene.js), with a word about whatever
 * section you are in: he waves when he has something new to say. Click him to hear it again;
 * × tucks him away for this visit.
 */
export default function RiffGuide({ onPlay, active = true }) {
  const reduced = useReduced();
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [gl] = useState(canWebGL);
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem("riff-guide") === "off";
    } catch {
      return false;
    }
  });
  const [section, setSection] = useState("hero");
  const [open, setOpen] = useState(false);

  // which section you're in
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && setSection(en.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  // a new section: a new word, for a while
  useEffect(() => {
    if (hidden || !TIPS[section]) return undefined;
    setOpen(true);
    sceneRef.current?.wave();
    const id = setTimeout(() => setOpen(false), 7000);
    return () => clearTimeout(id);
  }, [section, hidden]);

  useEffect(() => {
    if (!gl || hidden) return undefined;
    let disposed = false;
    const start = () =>
      import("../riff/guideScene")
        .then(({ createGuideScene }) => createGuideScene(canvasRef.current, { reduced }))
        .then((s) => {
          if (disposed) return s.dispose();
          sceneRef.current = s;
        })
        .catch(() => {});
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 400));
    idle(start, { timeout: 1500 });
    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [gl, hidden, reduced]);

  useEffect(() => {
    sceneRef.current?.setRunning(active);
  }, [active]);

  if (hidden) return null;
  const tip = TIPS[section];

  return (
    <div className={`guide ${section === "hero" ? "is-away" : ""}`} aria-live="polite">
      <AnimatePresence>
        {open && tip && (
          <motion.div
            key={section}
            className="guide__bubble"
            initial={{ opacity: 0, y: 10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96, transition: { duration: 0.2 } }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="guide__who">Riff</span>
            <p>{tip}</p>
            {onPlay && (
              <button type="button" className="guide__play" onClick={onPlay}>
                <Gamepad2 size={14} aria-hidden="true" /> Play as Riff
              </button>
            )}
            <button
              type="button"
              className="guide__close"
              aria-label="Hide Riff"
              onClick={() => {
                setHidden(true);
                try {
                  sessionStorage.setItem("riff-guide", "off");
                } catch {
                  /* fine */
                }
              }}
            >
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        className="guide__bot"
        onClick={() => {
          setOpen((o) => !o);
          sceneRef.current?.nod();
        }}
        aria-label="Riff, your guide: show the hint"
      >
        {gl ? <canvas ref={canvasRef} className="guide__canvas" /> : <span className="guide__fallback">R</span>}
      </button>
    </div>
  );
}
