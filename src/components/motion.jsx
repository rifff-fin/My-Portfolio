import React, { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useSpring } from "framer-motion";
import { useReduced } from "../lib/motionPref";

/*
 * Shared motion pieces. Everything animates transform and opacity only (no blur filters),
 * so many elements can enter at once without dropping frames. With reduced motion the
 * MotionConfig in App skips the movement and keeps the fades.
 */
const EASE = [0.22, 1, 0.36, 1];
const VIEW = { once: true, margin: "0px 0px -10% 0px" };

/** Fades and lifts its children the first time they scroll into view. */
export function Reveal({ children, delay = 0, y = 28, className, as = "div", ...rest }) {
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.8, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Children (StaggerItem) appear one after another. */
export function Stagger({ children, className, gap = 0.08, delay = 0, as = "div", ...rest }) {
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={VIEW}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

export function StaggerItem({ children, className, as = "div", ...rest }) {
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag className={className} variants={itemVariants} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * A heading whose lines rise out of a mask when it scrolls in. GSAP SplitText does the work
 * (hooks/useScrollMotion.js, the finprojukti.tech / LANGLOK reveal); with reduced motion the
 * heading is simply there.
 */
export function SplitText({ text, as = "h2", className }) {
  const Tag = as;
  // "About *me*": the starred part is the second, quieter voice; an orange square ends it
  const parts = text.split(/\*([^*]+)\*/);
  return (
    <Tag className={`split-text ${className ?? ""}`} data-reveal="lines">
      {parts.map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}
      <span className="sq" aria-hidden="true" />
    </Tag>
  );
}

/** Pulls its child toward the cursor while hovered (mouse only). */
export function Magnetic({ children, strength = 0.3, className }) {
  const reduce = useReduced();
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.span
      ref={ref}
      className={`magnetic ${className ?? ""}`}
      style={{ x, y, display: "inline-flex" }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.span>
  );
}

/**
 * A card that tilts toward the cursor and carries a spotlight (--mx / --my) the stylesheet
 * can use for a soft glow under the pointer.
 */
export const TiltCard = React.forwardRef(function TiltCard(
  { children, className, max = 8, style, as = "div", ...rest },
  forwardedRef
) {
  const reduce = useReduced();
  const local = useRef(null);
  const rx = useSpring(0, { stiffness: 180, damping: 18 });
  const ry = useSpring(0, { stiffness: 180, damping: 18 });
  const Tag = motion[as] ?? motion.div;

  const setRef = (el) => {
    local.current = el;
    if (typeof forwardedRef === "function") forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };

  const onMove = (e) => {
    const el = local.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    if (reduce) return;
    const m = Math.min(max, 2.5); // a hint of depth, not a toy
    ry.set((px - 0.5) * m * 2);
    rx.set(-(py - 0.5) * m * 2);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <Tag
      ref={setRef}
      className={`tilt-card ${className ?? ""}`}
      style={{ ...style, rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      {...rest}
    >
      {children}
    </Tag>
  );
});

/** Counts up to a value like "25+" or "3+" when it scrolls into view. */
export function CountUp({ value, duration = 1.6, className }) {
  const reduce = useReduced();
  const ref = useRef(null);
  const inView = useInView(ref, VIEW);
  const match = String(value).match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const target = match ? parseFloat(match[2]) : 0;
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => mv.on("change", (v) => setDisplay(Math.round(v))), [mv]);
  useEffect(() => {
    if (!inView) return undefined;
    if (reduce) {
      mv.set(target);
      return undefined;
    }
    const controls = animate(mv, target, { duration, ease: EASE });
    return () => controls.stop();
  }, [inView, mv, target, duration, reduce]);

  if (!match) return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className}>
      {match[1]}
      {display}
      {match[3]}
    </span>
  );
}
