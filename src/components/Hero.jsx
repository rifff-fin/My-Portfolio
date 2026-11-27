import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Gamepad2 } from "lucide-react";
import me2x from "../assets/rifat-cutout@2x.webp"; // sharpened 2x: crisp on every screen
import { Magnetic } from "./motion";
import { useReduced } from "../lib/motionPref";
import { useDhakaTime } from "../lib/useDhakaTime";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/hero.css";

const EASE = [0.22, 1, 0.36, 1];

/** A word whose letters come out from behind him: each starts tucked toward the middle. */
function Letters({ text, ready, delay = 0, className }) {
  const chars = [...text];
  const mid = (chars.length - 1) / 2;
  return (
    <span className={className} aria-hidden="true">
      {chars.map((c, i) => (
        <motion.span
          key={i}
          className="landing__char"
          initial={{ x: `${(mid - i) * 55}%`, opacity: 0 }}
          animate={ready ? { x: "0%", opacity: 1 } : undefined}
          transition={{ duration: 1.3, ease: EASE, delay: delay + Math.abs(i - mid) * 0.05 }}
        >
          {c === " " ? " " : c}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * The landing (00, the start). Rifat stands between the two halves of his name: "Abdullah"
 * behind him, "Al Rifat." in outline in front. The layers move at their own depths with the
 * pointer and a warm light follows it. Below: what he does, what he is building now, where he
 * is and what time it is there.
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

  return (
    <div className="landing">
      <div className="landing__meta" aria-hidden="true">
        <span>Full-stack developer · AI / ML</span>
        <span>00 — The start</span>
        <span>Founder, Fin Projukti</span>
      </div>

      <div className="landing__stage" ref={stageRef}>
        <span className="landing__light" aria-hidden="true" />
        <h1 className="landing__name">
          <span className="sr-only">Abdullah Al Rifat</span>
          <Letters text="Abdullah" ready={ready} delay={0.15} className="landing__row landing__row--back" />
          <Letters text="Al Rifat" ready={ready} delay={0.45} className="landing__row landing__row--front" />
        </h1>

        <motion.div
          className="landing__me"
          initial={{ y: 60, opacity: 0 }}
          animate={ready ? { y: 0, opacity: 1 } : undefined}
          transition={{ duration: 1.2, ease: EASE, delay: 0.35 }}
        >
          <span className="landing__pic">
            <img src={me2x} alt="Abdullah Al Rifat" width="420" height="558" draggable="false" />
          </span>
        </motion.div>

      </div>

      <motion.div
        className="landing__foot"
        initial={{ opacity: 0, y: 20 }}
        animate={ready ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 1, ease: EASE, delay: 0.9 }}
      >
        <div className="landing__intro">
          <p>
            Full-stack developer in Dhaka. I design and build web products end to end, and run
            Fin&nbsp;Projukti, a small web &amp; AI studio.
          </p>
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
        </div>

        <dl className="landing__facts">
          <div>
            <dt>Now</dt>
            <dd>
              <a href="#projects" onClick={go("projects")}>
                Building Sprénia’s website at Fin&nbsp;Projukti&nbsp;→
              </a>
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <i className="landing__live" aria-hidden="true" /> Available full-time from January 2027
            </dd>
          </div>
          <div>
            <dt>Based</dt>
            <dd>
              Dhaka, Bangladesh · <span className="landing__time">{time}</span> GMT+6
            </dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>
              <a href="mailto:rifat.lions.002@gmail.com">rifat.lions.002@gmail.com</a>
            </dd>
          </div>
        </dl>
      </motion.div>

      <button className="scroll-cue" onClick={() => scrollToSection("showreel")} aria-label="Scroll on: the showreel">
        <span className="scroll-cue__label">Scroll</span>
        <span className="scroll-cue__line" />
      </button>
    </div>
  );
}
