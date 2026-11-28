import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Gamepad2 } from "lucide-react";
import { createFluid } from "../hero/fluid";
import { useReduced } from "../lib/motionPref";
import { useDhakaTime } from "../lib/useDhakaTime";
import { scrollVelocity } from "../lib/smoothScroll";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/hero.css";

const EASE = [0.22, 1, 0.36, 1];

/**
 * The landing (00, the start): liquid ink. Two inks pour in from opposite sides, orange from
 * the left and obsidian from the right, and fold into each other in the middle; the pointer
 * pushes them, and scrolling pushes them down (hero/fluid.js, on the GPU). Very little text:
 * two small labels, the name, and the way into the game. The landing is taller than the screen and its stage holds
 * while you scroll through it: the orange stops, the black closes in, the picture settles into
 * the page's own dark, and the TV rises out of it.
 */
export default function Hero({ ready = true, onPlay }) {
  const reduced = useReduced();
  const time = useDhakaTime();
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const fluidRef = useRef(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    // how far through the landing's hold (0 at the top, 1 when the dark has settled)
    const progress = () => {
      const span = root.offsetHeight - window.innerHeight;
      return span > 0 ? Math.min(1, Math.max(0, -root.getBoundingClientRect().top / span)) : 0;
    };
    const mark = (p) => root.style.setProperty("--p", p.toFixed(4));
    let fluid = null;
    try {
      fluid = createFluid(canvasRef.current, {
        reduced,
        getScrollVelocity: scrollVelocity,
        getProgress: progress,
        onFrame: mark,
      });
    } catch (e) {
      if (import.meta.env.DEV) console.warn("liquid ink:", e);
      fluid = null;
    }
    fluidRef.current = fluid;
    setStill(!fluid);
    // without the live loop, the labels still fade on scroll
    const onScroll = () => mark(progress());
    if (!fluid || reduced) {
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    return () => {
      fluid?.dispose();
      fluidRef.current = null;
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced]);

  // the inks begin to pour when the landing is shown, and rest while the game covers it
  useEffect(() => {
    const f = fluidRef.current;
    if (ready) f?.start();
    f?.pause(!ready);
  }, [ready, reduced]);

  const fade = (delay) => ({
    initial: { opacity: 0 },
    animate: ready ? { opacity: 1 } : undefined,
    transition: { duration: 1.2, ease: EASE, delay },
  });
  // letter by letter, but a word never breaks across lines
  const letters = (text, from, cls) => {
    let n = from;
    return text.split(" ").map((word, w) => (
      <React.Fragment key={`${from}-${w}`}>
        {w > 0 && " "}
        <span className="hero__word">
          {[...word].map((ch) => {
            const i = n++;
            return (
              <span className="hero__cmask" key={i}>
                <motion.span
                  className={`hero__c ${cls || ""}`}
                  initial={{ y: "110%" }}
                  animate={ready ? { y: "0%" } : undefined}
                  transition={{
                    duration: 1.2,
                    ease: EASE,
                    delay: 0.6 + i * 0.035,
                  }}
                >
                  {ch}
                </motion.span>
              </span>
            );
          })}
        </span>
      </React.Fragment>
    ));
  };

  return (
    <div className="landing hero" ref={rootRef}>
      <div className="hero__stage">
        <canvas className="hero__ink" ref={canvasRef} aria-hidden="true" />
        {still && <span className="hero__still" aria-hidden="true" />}

        <div className="hero__ui">
          <div className="hero__tags">
            <motion.p {...fade(0.3)}>Full-stack developer</motion.p>
            <motion.p {...fade(0.45)}>
              Founder <span>—</span> Fin Projukti
            </motion.p>
          </div>

          <div className="hero__lead">
            <h1 className="hero__name">
              <span className="sr-only">Abdullah Al Rifat</span>
              <span aria-hidden="true">
                {letters("Abdullah", 0)} {letters("Al Rifat", 8, "is-soft")}
                <motion.i
                  className="sq hero__sq"
                  initial={{ scale: 0 }}
                  animate={ready ? { scale: 1 } : undefined}
                  transition={{ duration: 0.6, ease: EASE, delay: 1.35 }}
                />
              </span>
            </h1>
            {onPlay && (
              <motion.button type="button" className="hero__play" onClick={onPlay} {...fade(1.7)}>
                <span className="hero__play-ic" aria-hidden="true">
                  <Gamepad2 size={19} strokeWidth={2} />
                </span>
                <span className="hero__play-txt">
                  Explore about me <em>by playing a game</em>
                </span>
                <ArrowRight size={16} className="hero__play-go" aria-hidden="true" />
              </motion.button>
            )}
          </div>

          <motion.div className="hero__foot" {...fade(1.4)}>
            <span>
              <i className="landing__live" aria-hidden="true" /> Available full-time from January 2027
            </span>
            <span>
              Dhaka <b>{time}</b>
            </span>
          </motion.div>
        </div>

        <button className="scroll-cue" onClick={() => scrollToSection("showreel")} aria-label="Scroll on: the showreel">
          <span className="scroll-cue__label">Scroll</span>
          <span className="scroll-cue__line" />
        </button>
      </div>
    </div>
  );
}
