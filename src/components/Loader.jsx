import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import FinMark from "./FinMark";
import { LOGO_STROKE_D, LOGO_VIEWBOX } from "../brand/finLogo";
import { isReduced } from "../lib/motionPref";
import me from "../assets/me.jpg";
import "../styles/loader.css";

const EASE = [0.76, 0, 0.24, 1];
const FULL_TEXT = "Loading portfolio assets...";

/**
 * The Fin logo draws itself (foot, the climb, the node) while a line types out, then the
 * curtain opens. About 2.4 s with motion, under a second without.
 */
export default function Loader({ onComplete }) {
  const [displayText, setDisplayText] = useState("");
  const done = useRef(onComplete);
  done.current = onComplete;

  useEffect(() => {
    const reduced = isReduced();
    const total = reduced ? 700 : 2400;
    new Image().src = me; // the hero photo loads while the logo draws

    let i = 0;
    const typing = setInterval(() => {
      i += 1;
      setDisplayText(FULL_TEXT.slice(0, i));
      if (i >= FULL_TEXT.length) clearInterval(typing);
    }, reduced ? 10 : 1700 / FULL_TEXT.length);
    const timer = setTimeout(() => done.current?.(), total);

    return () => {
      clearInterval(typing);
      clearTimeout(timer);
    };
  }, []);

  return (
    <motion.div className="loader" exit={{ opacity: 0 }} transition={{ duration: 0.2, delay: 0.7 }}>
      <motion.div
        className="loader__half loader__half--top"
        exit={{ y: "-100%" }}
        transition={{ duration: 0.85, ease: EASE }}
      />
      <motion.div
        className="loader__half loader__half--bottom"
        exit={{ y: "100%" }}
        transition={{ duration: 0.85, ease: EASE }}
      />

      <motion.div
        className="loader__center"
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <div className="loader__logo">
          <FinMark draw title="Fin" />
          {/* the light node travelling up the steps, as on finprojukti.tech */}
          <svg className="loader__node" viewBox={LOGO_VIEWBOX} aria-hidden="true">
            <defs>
              <radialGradient id="loaderGlow">
                <stop offset="0" stopColor="#fff3e6" />
                <stop offset="0.45" stopColor="#ffd2a8" stopOpacity="0.8" />
                <stop offset="1" stopColor="#ff7a1b" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle r="26" fill="url(#loaderGlow)" opacity="0">
              <animateMotion
                path={LOGO_STROKE_D}
                begin="0.35s"
                dur="1.3s"
                fill="freeze"
                calcMode="spline"
                keyPoints="0;1"
                keyTimes="0;1"
                keySplines="0.22 1 0.36 1"
              />
              <animate
                attributeName="opacity"
                values="0;1;1;0"
                keyTimes="0;0.1;0.85;1"
                begin="0.35s"
                dur="1.5s"
                fill="freeze"
              />
            </circle>
          </svg>
          <span className="loader__halo" aria-hidden="true" />
        </div>

        <p className="loader__name">Abdullah Al Rifat</p>
        <div className="loader__bar" aria-hidden="true">
          <span />
        </div>
      </motion.div>

      <motion.div className="loader-hacking-text" exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.3 }}>
        <div className="hacking-prompt">
          <span className="prompt-symbol">&gt;</span>
          <span className="typing-text">{displayText}</span>
          <span className="cursor-blink">_</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
