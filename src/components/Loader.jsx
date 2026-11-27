import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import FinMark from "./FinMark";
import { isReduced } from "../lib/motionPref";
import photo from "../assets/rifat-cutout@2x.webp";
import "../styles/loader.css";

const EASE = [0.76, 0, 0.24, 1];
const MARKS = ["0.3", "0.5", "0.7", "1", "1.5", "2", "3", "5", "10", "∞"];

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function bytesReceived() {
  try {
    const entries = [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ];
    const total = entries.reduce((sum, e) => sum + (e.transferSize || e.encodedBodySize || 0), 0);
    return total >= 1048576 ? `${(total / 1048576).toFixed(1)} MB` : `${Math.round(total / 1024)} KB`;
  } catch {
    return "—";
  }
}

/**
 * The opening shot: the page "focuses" on the name like a camera (the name sharpens while the
 * focus scale runs to ∞), with real readouts in the corners — how much of the page is ready
 * and how much has arrived over the network. Then the iris opens onto the site.
 * About 2.2 s with motion, half a second without.
 */
export default function Loader({ onComplete }) {
  const rootRef = useRef(null);
  const distRef = useRef(null);
  const pctRef = useRef(null);
  const bytesRef = useRef(null);
  const done = useRef(onComplete);
  done.current = onComplete;

  useEffect(() => {
    const reduced = isReduced();
    const duration = reduced ? 500 : 2100;
    const portrait = new Image();
    portrait.src = photo;
    const tasks = [document.fonts?.ready ?? Promise.resolve(), portrait.decode?.() ?? Promise.resolve()];
    let ready = 0;
    tasks.forEach((p) => Promise.resolve(p).catch(() => {}).then(() => (ready += 1)));

    const start = performance.now();
    let raf = 0;
    let frame = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      setTimeout(() => done.current?.(), reduced ? 0 : 220);
    };

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const shown = Math.min(t, 0.2 + (ready / tasks.length) * 0.8);
      const f = easeInOut(shown);
      rootRef.current?.style.setProperty("--f", f.toFixed(4));
      if (pctRef.current) pctRef.current.textContent = String(Math.round(shown * 100)).padStart(2, "0");
      if (distRef.current) distRef.current.textContent = f > 0.995 ? "∞" : (0.3 + f * f * 9.7).toFixed(2);
      if (bytesRef.current && frame++ % 6 === 0) bytesRef.current.textContent = bytesReceived();
      if (shown >= 1) finish();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const safety = setTimeout(finish, 6000); // a slow network never holds the page back

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
    };
  }, []);

  return (
    <motion.div
      ref={rootRef}
      className="loader"
      initial={{ "--iris": "0vmax" }}
      animate={{ "--iris": "0vmax" }}
      exit={{ "--iris": "76vmax" }}
      transition={{ duration: 1.05, ease: EASE }}
      role="status"
      aria-label="Loading the portfolio"
    >
      <span className="loader__iris" aria-hidden="true" />

      <div className="loader__hud loader__hud--tl">
        <FinMark className="loader__mark" draw />
        <span>abdullahalrifat.me — 2026</span>
      </div>
      <div className="loader__hud loader__hud--tr">
        Focusing <b ref={distRef}>0.30</b> m
      </div>
      <div className="loader__hud loader__hud--bl">
        Ready <b ref={pctRef}>00</b>%
      </div>
      <div className="loader__hud loader__hud--br">
        Received <b ref={bytesRef}>0 KB</b>
      </div>

      <div className="loader__frame" aria-hidden="true">
        <i /><i /><i /><i />
        <p className="loader__name">
          Abdullah <span>Al Rifat</span>
        </p>
        <div className="loader__ruler">
          <div className="loader__scale">
            {MARKS.map((m) => (
              <span key={m} className="loader__mark-label">
                {m}
              </span>
            ))}
          </div>
          <span className="loader__needle" />
        </div>
      </div>
    </motion.div>
  );
}
