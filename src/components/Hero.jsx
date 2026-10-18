import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import me from "../assets/me.jpg";
import FinMark from "./FinMark";
import { Magnetic } from "./motion";
import { scrollToSection } from "../utils/scrollHelper";
import { useReduced } from "../lib/motionPref";
import "../styles/hero.css";

const EASE = [0.22, 1, 0.36, 1];

const roles = [
  "Full-stack developer",
  "Automation engineer",
  "AI researcher",
  "Robotics engineer",
  "Problem solver",
];

/** Types a word, holds it, deletes it, moves to the next. */
function Typewriter({ words, typeSpeed = 55, deleteSpeed = 30, hold = 1900 }) {
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[index % words.length];
    let timer;
    if (!deleting) {
      if (text === word) timer = setTimeout(() => setDeleting(true), hold);
      else timer = setTimeout(() => setText(word.slice(0, text.length + 1)), typeSpeed);
    } else if (!text) {
      timer = setTimeout(() => {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      }, 250);
    } else {
      timer = setTimeout(() => setText(word.slice(0, text.length - 1)), deleteSpeed);
    }
    return () => clearTimeout(timer);
  }, [text, deleting, index, words, typeSpeed, deleteSpeed, hold]);

  return (
    <span className="typewriter">
      {text}
      <span className="typewriter-cursor" aria-hidden="true" />
    </span>
  );
}

const group = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } };
const rise = { hidden: { y: "105%" }, show: { y: "0%", transition: { duration: 1.15, ease: EASE } } };
const fade = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } } };

export default function Hero() {
  const reduce = useReduced();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotX = useSpring(useTransform(py, [-0.5, 0.5], [5, -5]), { stiffness: 120, damping: 20 });
  const rotY = useSpring(useTransform(px, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 20 });
  const bgX = useSpring(useTransform(px, [-0.5, 0.5], [24, -24]), { stiffness: 50, damping: 20 });
  const bgY = useSpring(useTransform(py, [-0.5, 0.5], [16, -16]), { stiffness: 50, damping: 20 });

  useEffect(() => {
    if (reduce) return undefined;
    const onMove = (e) => {
      px.set(e.clientX / window.innerWidth - 0.5);
      py.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [px, py, reduce]);

  const go = (id) => (e) => {
    e.preventDefault();
    scrollToSection(id);
  };

  return (
    <div className="hero-wrap">
      <div className="bg-layer" aria-hidden="true">
        <div className="hero-glow" />
        <motion.div className="bg-text" style={{ x: bgX, y: bgY }}>
          FIN.
        </motion.div>
      </div>

      <motion.div className="hero-grid" variants={group} initial="hidden" animate="show">
        <div className="hero-copy">
          <motion.a variants={fade} href="#fin-projukti" onClick={go("fin-projukti")} className="hero-eyebrow">
            <FinMark className="hero-eyebrow__mark" />
            Founder, Fin Projukti
            <span className="hero-eyebrow__sep" aria-hidden="true">/</span>
            Dhaka, Bangladesh
          </motion.a>

          <h1 className="hero-headline">
            <span className="hero-mask">
              <motion.span className="hero-line" variants={rise}>
                Abdullah Al Rifat
              </motion.span>
            </span>
            <span className="hero-mask">
              <motion.em className="hero-line hero-line--serif" variants={rise}>
                Full-stack developer &amp; founder.
              </motion.em>
            </span>
          </h1>

          <motion.p variants={fade} className="hero-lede">
            A final-semester CSE student at BRAC University and founder of Fin Projukti. I build and
            deploy MERN applications end to end, and apply AI and machine learning with Python.
          </motion.p>

          <motion.p variants={fade} className="hero-role">
            <span className="hero-role__label">Now</span>
            <Typewriter words={roles} />
          </motion.p>

          <motion.div variants={fade} className="hero-ctas">
            <Magnetic>
              <a className="btn" href="#projects" onClick={go("projects")}>
                View projects <ArrowUpRight size={16} />
              </a>
            </Magnetic>
            <Magnetic>
              <a className="btn ghost" href="#contact" onClick={go("contact")}>
                Get in touch
              </a>
            </Magnetic>
          </motion.div>
        </div>

        <motion.figure variants={fade} className="hero-portrait">
          <motion.div
            className="photo-stage"
            style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformPerspective: 900 }}
          >
            <span className="photo-orbit photo-orbit--a" aria-hidden="true"><i /></span>
            <span className="photo-orbit photo-orbit--b" aria-hidden="true"><i /></span>
            <div className="photo-wrapper">
              <img src={me} alt="Abdullah Al Rifat" />
            </div>
            <span className="photo-corners" aria-hidden="true" />
          </motion.div>
          <figcaption className="hero-caption">
            <span>Fin</span> — not because it’s over, but because every ending begins a new chapter.
          </figcaption>
        </motion.figure>
      </motion.div>

      <motion.button
        className="scroll-cue"
        onClick={() => scrollToSection("about")}
        aria-label="Scroll to About"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.8 }}
      >
        <span className="scroll-cue__line" />
        <span className="scroll-cue__label">Scroll</span>
      </motion.button>
    </div>
  );
}
