import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Gamepad2 } from "lucide-react";
import { Magnetic } from "./motion";
import { useReduced } from "../lib/motionPref";
import { useDhakaTime } from "../lib/useDhakaTime";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/hero.css";

const EASE = [0.22, 1, 0.36, 1];

const NAME = "Abdullah Al Rifat";
const REST = "is a full-stack developer in Dhaka, building web products end to end";

/** The sentence, word by word: each rises into place in turn. */
function Words({ text, ready, delay = 0, step = 0.045, className }) {
  // the space sits between the words' boxes (inside one it would collapse)
  return text.split(" ").map((w, i) => (
    <React.Fragment key={i}>
      <span className="landing__word">
        <motion.span
          className={className}
          initial={{ y: "0.9em", opacity: 0 }}
          animate={ready ? { y: "0em", opacity: 1 } : undefined}
          transition={{ duration: 0.9, ease: EASE, delay: delay + i * step }}
        >
          {w}
        </motion.span>
      </span>{" "}
    </React.Fragment>
  ));
}

/**
 * The landing (00, the start): one sentence says who he is (his name, bright, then the rest),
 * as rauno.me does, and a warm light follows the pointer. Below the sentence: the way in, and
 * whether he is free and what time it is in Dhaka.
 */
export default function Hero({ ready = true, onPlay }) {
  const reduced = useReduced();
  const stageRef = useRef(null);
  const time = useDhakaTime();

  // the pointer, eased: --px/--py (−1..1) for the depths, --lx/--ly (px) for the light
  useEffect(() => {
    const el = stageRef.current;
    if (!el || reduced) return undefined;
    const t = { px: 0, py: 0, lx: 0.5, ly: 0.35 };
    const c = { ...t };
    let raf = 0;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      t.px = ((e.clientX - r.left) / r.width) * 2 - 1;
      t.py = ((e.clientY - r.top) / r.height) * 2 - 1;
      t.lx = (e.clientX - r.left) / r.width;
      t.ly = (e.clientY - r.top) / r.height;
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      let moved = false;
      for (const k of ["px", "py", "lx", "ly"]) {
        const d = t[k] - c[k];
        if (Math.abs(d) > 1e-4) {
          c[k] += d * 0.08;
          moved = true;
        }
      }
      if (!moved) return;
      el.style.setProperty("--px", c.px.toFixed(4));
      el.style.setProperty("--py", c.py.toFixed(4));
      el.style.setProperty("--lx", `${(c.lx * 100).toFixed(2)}%`);
      el.style.setProperty("--ly", `${(c.ly * 100).toFixed(2)}%`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduced]);

  const go = (id) => (e) => {
    e.preventDefault();
    scrollToSection(id);
  };

  const words = NAME.split(" ").length + REST.split(" ").length;
  return (
    <div className="landing">
      <div className="landing__stage" ref={stageRef}>
        <span className="landing__light" aria-hidden="true" />
      </div>

      <div className="landing__copy">
        <motion.p
          className="landing__kicker"
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : undefined}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          Founder, Fin&nbsp;Projukti
        </motion.p>
        <h1 className="landing__title">
          <Words text={NAME} ready={ready} delay={0.2} className="is-name" />
          <Words text={REST} ready={ready} delay={0.2 + 3 * 0.045} />
          <motion.i
            className="landing__dot"
            aria-hidden="true"
            initial={{ scale: 0 }}
            animate={ready ? { scale: 1 } : undefined}
            transition={{ duration: 0.5, ease: EASE, delay: 0.3 + words * 0.045 }}
          />
        </h1>
        <motion.div
          className="landing__foot"
          initial={{ opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.9, ease: EASE, delay: 0.5 + words * 0.045 }}
        >
          <div className="landing__ctas">
            <Magnetic>
              <a className="btn" href="#projects" onClick={go("projects")}>
                View projects <ArrowUpRight size={16} />
              </a>
            </Magnetic>
            {onPlay && (
              <Magnetic>
                <button type="button" className="btn ghost" onClick={onPlay}>
                  <Gamepad2 size={16} /> Play as Riff
                </button>
              </Magnetic>
            )}
          </div>
          <p className="landing__status">
            <span>
              <i className="landing__live" aria-hidden="true" /> Available full-time from January 2027
            </span>
            <span>
              Dhaka · <span className="landing__time">{time}</span> GMT+6
            </span>
          </p>
        </motion.div>
      </div>

      <button className="scroll-cue" onClick={() => scrollToSection("showreel")} aria-label="Scroll on: the showreel">
        <span className="scroll-cue__label">Scroll</span>
        <span className="scroll-cue__line" />
      </button>
    </div>
  );
}
