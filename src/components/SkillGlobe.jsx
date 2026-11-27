import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useReduced } from "../lib/motionPref";
import { dustBus } from "../space/dustBus";
import { globePoints, skillPoints } from "../space/branchGlobe";
import "../styles/skillglobe.css";

const EASE = [0.22, 1, 0.36, 1];

/**
 * Every skill as a point on a turning globe (the skills spread evenly over the sphere). Drag
 * to spin it. Click a point and the globe turns it to face you and zooms in: the skill comes
 * up big with its area and the skills beside it. Next / previous (or ← →) zoom on to the next
 * one; Escape or × zooms back out.
 */
export default function SkillGlobe({ groups }) {
  const reduced = useReduced();
  const items = useMemo(() => groups.flatMap((g, gi) => g.items.map((name) => ({ name, group: g.label, gi }))), [groups]);
  const pts = useMemo(() => skillPoints(items.length), [items]);
  const rootRef = useRef(null);
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const dotsRef = useRef([]);
  const rot = useRef({ yaw: 0.4, pitch: 0.35, ty: null, tp: null, drag: null, hover: false });
  const [pick, setPick] = useState(-1);
  const pickRef = useRef(-1);

  useEffect(() => {
    pickRef.current = pick;
    if (pick >= 0) {
      const [x, y, z] = pts[pick];
      const r = rot.current;
      // the turn that brings this point to the front, taken the short way round
      const yaw = Math.atan2(x, z);
      let dy = yaw - r.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      r.ty = r.yaw + dy;
      r.tp = Math.atan2(y, Math.hypot(x, z));
    } else {
      rot.current.ty = null;
      rot.current.tp = null;
    }
  }, [pick, pts]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let size = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ctx = canvasRef.current?.getContext("2d");
    let P = null; // the fallback's points, made the first time they are needed
    let grow = reduced ? 9 : 0; // how far the fallback globe has grown (growth order 0..9)

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = rot.current;
      const box = boxRef.current;
      if (!box) return;
      if (r.ty !== null) {
        const k = 1 - Math.exp(-dt * 5);
        r.yaw += (r.ty - r.yaw) * k;
        r.pitch += (r.tp - r.pitch) * k;
      } else if (!r.drag && !r.hover && !reduced) {
        r.yaw += dt * 0.22;
      }
      const R = box.clientWidth * 0.42;
      const cy = Math.cos(r.yaw);
      const sy = Math.sin(r.yaw);
      const cp = Math.cos(r.pitch);
      const sp = Math.sin(r.pitch);
      const picked = pickRef.current;
      // the page's dust draws this globe where it can (like "Fin." at the end), turned with us
      dustBus.globe.yaw = r.yaw;
      dustBus.globe.pitch = r.pitch;
      const dust = document.documentElement.classList.contains("dust");

      // the globe, drawn here only when the dust can't: it grows in like the dust's
      if (ctx && !dust) {
        if (!P) P = globePoints(3600, pts.length);
        grow = Math.min(9, grow + dt * 4.5);
        const cv = ctx.canvas;
        if (size !== box.clientWidth) {
          size = box.clientWidth;
          cv.width = cv.height = Math.round(size * dpr);
        }
        const W = cv.width;
        const c = W / 2;
        const Rd = R * dpr;
        const dim = picked >= 0 ? 0.5 : 1;
        ctx.clearRect(0, 0, W, W);
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "#ff8a33";
        for (let i = 0; i < P.length; i += 4) {
          if (P[i + 3] > grow) continue;
          const x = P[i];
          const y = P[i + 1];
          const z = P[i + 2];
          const x1 = x * cy - z * sy;
          const z1 = x * sy + z * cy;
          const y2 = y * cp - z1 * sp;
          const z2 = y * sp + z1 * cp;
          const front = (z2 + 1) / 2;
          const d = (0.7 + front * 1.4) * dpr;
          ctx.globalAlpha = (P[i + 3] % 1) * (0.07 + front * front * 0.8) * dim;
          ctx.fillRect(c + x1 * Rd - d / 2, c - y2 * Rd - d / 2, d, d);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }

      // the skills on it
      pts.forEach(([x, y, z], i) => {
        const el = dotsRef.current[i];
        if (!el) return;
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const front = (z2 + 1) / 2;
        el.style.transform = `translate3d(${(x1 * R).toFixed(1)}px, ${(-y2 * R).toFixed(1)}px, 0) scale(${(0.45 + front * 0.75) * (i === picked ? 1.8 : 1)})`;
        el.style.opacity = String(picked >= 0 && i !== picked ? 0.18 + front * 0.25 : 0.2 + front * 0.8);
        el.style.zIndex = String(Math.round(front * 100));
        el.classList.toggle("is-front", z2 > 0.55);
      });
    };

    // it turns only while it is on screen
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    if (rootRef.current) io.observe(rootRef.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [pts, reduced]);

  useEffect(() => {
    if (pick < 0) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setPick(-1);
      if (e.key === "ArrowRight") setPick((p) => (p + 1) % items.length);
      if (e.key === "ArrowLeft") setPick((p) => (p - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, items.length]);

  // drag to spin
  const onDown = (e) => {
    if (e.target.closest(".globe-dot")) return;
    rot.current.drag = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    const r = rot.current;
    if (!r.drag) return;
    r.yaw += (e.clientX - r.drag.x) * 0.006;
    r.pitch = Math.max(-1.2, Math.min(1.2, r.pitch + (e.clientY - r.drag.y) * 0.006));
    r.drag = { x: e.clientX, y: e.clientY };
    r.ty = r.tp = null;
  };
  const onUp = () => {
    rot.current.drag = null;
    if (pickRef.current >= 0) setPick(-1);
  };

  const cur = pick >= 0 ? items[pick] : null;
  const siblings = cur ? items.filter((it) => it.group === cur.group && it.name !== cur.name) : [];

  return (
    <div className={`globe ${pick >= 0 ? "is-zoomed" : ""}`} ref={rootRef}>
      <div
        className="globe__stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerEnter={() => (rot.current.hover = true)}
        onPointerLeave={() => (rot.current.hover = false)}
      >
        <div className="globe__ball" ref={boxRef}>
          <div className="globe__dust dust-only" data-dust="globe" aria-hidden="true" />
          <canvas className="globe__canvas dust-fallback" ref={canvasRef} aria-hidden="true" />
          <div className="globe__dots">
            {items.map((it, i) => (
              <button
                key={it.name}
                type="button"
                ref={(el) => (dotsRef.current[i] = el)}
                className={`globe-dot g${it.gi % 8} ${i === pick ? "is-picked" : ""}`}
                onClick={() => setPick(i === pick ? -1 : i)}
                aria-label={`${it.name}, ${it.group}`}
                aria-pressed={i === pick}
              >
                <i />
                <span>{it.name}</span>
              </button>
            ))}
          </div>
        </div>
        <p className="globe__hint" aria-hidden="true">
          {pick >= 0 ? "← → for the next skill · Esc to zoom out" : "Drag to spin · click a point to zoom in"}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {cur && (
          <motion.div
            key={cur.name}
            className="globe-card"
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.15, transition: { duration: 0.18 } }}
            transition={{ duration: 0.5, ease: EASE }}
            role="dialog"
            aria-label={cur.name}
          >
            <span className="globe-card__k">
              {String(cur.gi + 1).padStart(2, "0")} — {cur.group}
            </span>
            <h3>
              {cur.name}
              <span className="sq" aria-hidden="true" />
            </h3>
            {siblings.length > 0 && (
              <>
                <span className="globe-card__k is-muted">Beside it</span>
                <ul>
                  {siblings.map((s) => (
                    <li key={s.name}>
                      <button type="button" onClick={() => setPick(items.findIndex((it) => it.name === s.name))}>
                        {s.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="globe-card__nav">
              <button type="button" onClick={() => setPick((p) => (p - 1 + items.length) % items.length)} aria-label="Previous skill">
                <ChevronLeft size={16} />
              </button>
              <span>
                {pick + 1} / {items.length}
              </span>
              <button type="button" onClick={() => setPick((p) => (p + 1) % items.length)} aria-label="Next skill">
                <ChevronRight size={16} />
              </button>
              <button type="button" className="globe-card__close" onClick={() => setPick(-1)} aria-label="Zoom out">
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
