import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { canWebGL } from "../utils/webgl";
import {
  arrive,
  chatter,
  clicks,
  dash,
  fastScroll,
  goHome,
  greetings,
  hoverCard,
  judging,
  sectionLines,
} from "../bot/lines";
import { isReduced } from "../lib/motionPref";
import "../styles/mascot.css";

const IDLE_MS = 14000; // quiet this long → riff starts judging
const CHATTER_MS = 32000; // silent this long while you browse → riff makes small talk
const REST_MS = 1200; // cursor still this long → riff may walk over to it
const TRIP_GAP_MS = 6000; // at least this long between trips
const AWAY_MS = 9000; // after this long at a spot, riff moves on (home or somewhere new)
const WANDER_MS = [7000, 11000]; // left alone, riff strolls somewhere new this often

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);

/**
 * riff, the Fin logo as a character in the bottom-left corner (three.js in
 * three/mascotEngine.js). This side decides what it says and does: greets with a wave,
 * comments on each section, judges you when you go quiet or scroll too fast, reacts to cards
 * and clicks, and talks through a speech bubble. The chat icon above it asks for a line.
 */
export default function Mascot() {
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const tuckedRef = useRef(false);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const sayRef = useRef(() => {});
  const clickCount = useRef(0);
  const [ready, setReady] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [onRight, setOnRight] = useState(false); // bubble opens leftward near the right edge
  const [bubble, setBubble] = useState(null); // { id, text }
  const [typed, setTyped] = useState("");
  const [enabled] = useState(canWebGL);

  useEffect(() => {
    if (!enabled) return undefined;
    let disposed = false;
    const cleanups = [];
    const timers = { typing: 0, hide: 0 };
    const last = {};
    let lastSpoke = 0;
    let lastActive = Date.now();

    /** A random line from `pool`, never the same as the previous one from it. */
    const pick = (pool, key) => {
      let line;
      do line = pool[Math.floor(Math.random() * pool.length)];
      while (pool.length > 1 && line === last[key]);
      last[key] = line;
      return line;
    };

    const say = (text, { mood = "neutral", gesture = null, hold } = {}) => {
      const e = engineRef.current;
      if (!e) return;
      clearInterval(timers.typing);
      clearTimeout(timers.hide);
      lastSpoke = Date.now();
      setBubble({ id: lastSpoke, text });
      setTyped("");
      e.mood(mood);
      if (gesture) e.gesture(gesture, hold ?? 2.6);
      e.talk(true);
      let i = 0;
      timers.typing = setInterval(() => {
        i += 1;
        setTyped(text.slice(0, i));
        if (i >= text.length) {
          clearInterval(timers.typing);
          e.talk(false);
        }
      }, 28);
      timers.hide = setTimeout(() => {
        setBubble(null);
        e.mood("neutral");
      }, 2800 + text.length * 45);
    };
    sayRef.current = say;

    const boot = () =>
      import("../three/mascotEngine").then(({ createMascot }) => {
        if (disposed || !canvasRef.current) return;
        const engine = createMascot(canvasRef.current);
        engineRef.current = engine;
        setReady(true);
        const on = (target, type, fn, opts) => {
          target.addEventListener(type, fn, opts);
          cleanups.push(() => target.removeEventListener(type, fn, opts));
        };
        const later = (fn, ms) => {
          const id = setTimeout(fn, ms);
          cleanups.push(() => clearTimeout(id));
        };

        later(() => say(pick(greetings, "greet"), { mood: "happy", gesture: "wave", hold: 2.4 }), 900);

        /* ---- travelling: the cursor decides where riff goes ---- */
        const pos = { x: 0, y: 0 }; // offset from the home corner, px
        let raf = 0;
        let travelling = false;
        let away = false;
        let awaySince = 0;
        let lastTrip = Date.now();
        cleanups.push(() => cancelAnimationFrame(raf));

        const apply = () => {
          const el = wrapRef.current;
          if (!el) return;
          el.style.translate = `${pos.x}px ${pos.y}px`;
          setOnRight(el.getBoundingClientRect().left > innerWidth - 330);
        };
        const canTravel = () =>
          !isReduced() &&
          !tuckedRef.current &&
          innerWidth > 700 &&
          matchMedia("(pointer: fine)").matches &&
          !document.activeElement?.matches?.("input, textarea");

        /** Walk (eased, bouncing) or dash (fast, stretched) to an offset from home. */
        const travel = (tx, ty, fast, onArrive) => {
          cancelAnimationFrame(raf);
          const fx = pos.x;
          const fy = pos.y;
          const dx = tx - fx;
          const dy = ty - fy;
          const dist = Math.hypot(dx, dy);
          if (dist < 30) {
            onArrive?.();
            return;
          }
          const dur = fast ? clamp(dist / 2200, 0.25, 0.6) : clamp(dist / 520, 0.8, 2.6);
          travelling = true;
          lastTrip = Date.now();
          engine.move(Math.abs(dx) > 40 ? Math.sign(dx) : 0, fast);
          const t0 = performance.now();
          const step = (now) => {
            const p = Math.min(1, (now - t0) / 1000 / dur);
            const e = fast ? easeOut(p) : easeInOut(p);
            pos.x = fx + dx * e;
            pos.y = fy + dy * e;
            apply();
            if (p < 1) raf = requestAnimationFrame(step);
            else {
              travelling = false;
              engine.move(null);
              onArrive?.();
            }
          };
          raf = requestAnimationFrame(step);
        };

        /** The offset that puts riff beside the cursor, on the roomier side, inside the window. */
        const spotNear = (px, py) => {
          const r = wrapRef.current.getBoundingClientRect();
          const homeLeft = r.left - pos.x;
          const homeTop = r.top - pos.y;
          const left = clamp(px > innerWidth / 2 ? px - r.width - 50 : px + 50, 8, innerWidth - r.width - 30);
          const top = clamp(py - r.height * 0.55, 150, innerHeight - r.height - 6);
          return { x: left - homeLeft, y: top - homeTop };
        };

        const arrived = () => {
          away = Math.hypot(pos.x, pos.y) > 30;
          awaySince = Date.now();
        };

        const walkTo = (px, py) => {
          const to = spotNear(px, py);
          if (Math.hypot(to.x - pos.x, to.y - pos.y) < 260) return;
          travel(to.x, to.y, false, () => {
            arrived();
            const judge = Math.random() < 0.5;
            say(pick(arrive, "arrive"), {
              mood: judge ? "judge" : "happy",
              gesture: judge ? "hips" : "point",
              hold: 3,
            });
          });
        };

        const dashTo = (px, py) => {
          const to = spotNear(px, py);
          if (Math.hypot(to.x - pos.x, to.y - pos.y) < 200) return;
          say(pick(dash, "dash"), { mood: "surprised" });
          travel(to.x, to.y, true, arrived);
        };

        on(window, "resize", () => {
          cancelAnimationFrame(raf);
          travelling = false;
          engine.move(null);
          pos.x = 0;
          pos.y = 0;
          away = false;
          apply();
        });

        /** A random spot in the lower half of the screen, where riff covers the least. */
        const wanderSpot = () => {
          const r = wrapRef.current.getBoundingClientRect();
          const homeLeft = r.left - pos.x;
          const homeTop = r.top - pos.y;
          const left = 8 + Math.random() * Math.max(0, innerWidth - r.width - 60);
          const top = innerHeight * 0.5 + Math.random() * Math.max(0, innerHeight * 0.5 - r.height - 6);
          return { x: left - homeLeft, y: top - homeTop };
        };
        let nextWander = Date.now() + WANDER_MS[0];

        // after a while at a spot: go home or stroll somewhere new; left alone: wander
        const homeTick = setInterval(() => {
          const now = Date.now();
          if (travelling || now - lastSpoke < 2500 || !canTravel()) return;
          if (away && now - awaySince > AWAY_MS) {
            if (Math.random() < 0.45) {
              say(pick(goHome, "home"), { mood: "neutral" });
              travel(0, 0, false, () => (away = false));
            } else {
              const to = wanderSpot();
              travel(to.x, to.y, false, arrived);
            }
            nextWander = now + WANDER_MS[0] + Math.random() * (WANDER_MS[1] - WANDER_MS[0]);
          } else if (!away && now > nextWander && now - lastTrip > TRIP_GAP_MS) {
            const to = wanderSpot();
            travel(to.x, to.y, Math.random() < 0.15, arrived); // now and then a quick dash
            nextWander = now + WANDER_MS[0] + Math.random() * (WANDER_MS[1] - WANDER_MS[0]);
          }
        }, 1000);
        cleanups.push(() => clearInterval(homeTick));

        // watch the cursor; a resting cursor may draw riff over, a fast flick may make it dash
        let rest = 0;
        let prev = null;
        cleanups.push(() => clearTimeout(rest));
        on(window, "pointermove", (e) => {
          lastActive = Date.now();
          const r = btnRef.current.getBoundingClientRect();
          engine.pointer(
            (e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.5),
            -(e.clientY - (r.top + r.height / 2)) / (innerHeight * 0.5)
          );
          if (e.pointerType !== "mouse") return;

          const now = performance.now();
          if (prev) {
            const v = Math.hypot(e.clientX - prev.x, e.clientY - prev.y) / Math.max(8, now - prev.t);
            if (v > 4 && !travelling && Date.now() - lastTrip > 9000 && Math.random() < 0.1 && canTravel()) {
              dashTo(e.clientX, e.clientY);
            }
          }
          prev = { x: e.clientX, y: e.clientY, t: now };

          clearTimeout(rest);
          const { clientX, clientY } = e;
          rest = setTimeout(() => {
            if (travelling || Date.now() - lastTrip < TRIP_GAP_MS || !canTravel() || Math.random() < 0.15) return;
            walkTo(clientX, clientY);
          }, REST_MS);
        }, { passive: true });

        // links make the head glow; resting on a card earns a comment
        let lastCard = 0;
        on(document, "pointerover", (e) => {
          const hit = e.target.closest?.("a, button");
          if (hit && !hit.closest(".mascot-wrap")) engine.excite();
          const card = e.target.closest?.(".project-card, .fin-card, .achievement-card");
          const now = Date.now();
          if (card && now - lastCard > 15000 && now - lastSpoke > 6000) {
            lastCard = now;
            say(pick(hoverCard, "card"), { mood: Math.random() < 0.35 ? "judge" : "happy", gesture: "point" });
          }
        }, { passive: true });

        // scrolling: too fast gets a reaction
        let prevY = scrollY;
        let prevT = performance.now();
        let lastFast = 0;
        on(window, "scroll", () => {
          lastActive = Date.now();
          const now = performance.now();
          const v = Math.abs(scrollY - prevY) / Math.max(16, now - prevT);
          prevY = scrollY;
          prevT = now;
          if (v > 4.5 && Date.now() - lastFast > 20000) {
            lastFast = Date.now();
            say(pick(fastScroll, "fast"), { mood: "surprised", gesture: "shrug" });
          }
        }, { passive: true });
        on(window, "keydown", () => (lastActive = Date.now()));

        // a line for each section as it reaches the middle of the screen
        let current = "hero";
        const io = new IntersectionObserver(
          (entries) =>
            entries.forEach((en) => {
              if (!en.isIntersecting || en.target.id === current) return;
              current = en.target.id;
              engine.pulse();
              const pool = sectionLines[current];
              if (!pool || Date.now() - lastSpoke < 5000) return;
              const judge = Math.random() < 0.3;
              say(pick(pool, current), {
                mood: judge ? "judge" : "neutral",
                gesture: judge ? "chin" : "point",
                hold: 3,
              });
            }),
          { rootMargin: "-45% 0px -50% 0px" }
        );
        document.querySelectorAll("main section[id]").forEach((el) => io.observe(el));
        cleanups.push(() => io.disconnect());

        // quiet visitor → judging; active visitor → small talk now and then
        const tick = setInterval(() => {
          const now = Date.now();
          if (document.hidden || now - lastSpoke < 9000) return;
          if (now - lastActive > IDLE_MS && now - lastSpoke > IDLE_MS) {
            say(pick(judging, "judge"), {
              mood: "judge",
              gesture: Math.random() < 0.5 ? "hips" : "chin",
              hold: 4.5,
            });
          } else if (now - lastSpoke > CHATTER_MS && now - lastActive < 8000) {
            say(pick(chatter, "chat"), { mood: "happy" });
          }
        }, 2000);
        cleanups.push(() => clearInterval(tick));
      });

    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 600));
    idle(() => boot().catch(() => {}));

    // step aside at the footer so it never covers the footer links
    const footer = document.querySelector(".site-footer");
    // on phones it also waits until the hero is scrolled past (it would cover the buttons)
    const hidden = { footer: false, hero: false };
    const updateTuck = () => {
      const t = hidden.footer || (hidden.hero && window.innerWidth < 700);
      tuckedRef.current = t;
      setTucked(t);
    };
    const footIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.target === footer) hidden.footer = en.isIntersecting;
        else hidden.hero = en.intersectionRatio > 0.35;
      });
      updateTuck();
    }, { threshold: [0, 0.35, 0.6] });
    if (footer) footIO.observe(footer);
    const heroEl = document.getElementById("hero");
    if (heroEl) footIO.observe(heroEl);

    return () => {
      disposed = true;
      clearInterval(timers.typing);
      clearTimeout(timers.hide);
      footIO.disconnect();
      cleanups.forEach((fn) => fn());
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [enabled]);

  const onPoke = () => {
    const n = clickCount.current++;
    engineRef.current?.gesture("hop");
    sayRef.current(clicks[Math.min(n, clicks.length - 1)], { mood: n >= 2 ? "judge" : "happy" });
  };

  const onChat = () =>
    sayRef.current(chatter[Math.floor(Math.random() * chatter.length)], { mood: "happy", gesture: "wave", hold: 1.6 });

  if (!enabled) return null;
  return (
    <div
      ref={wrapRef}
      className={`mascot-wrap ${ready ? "is-ready" : ""} ${tucked ? "is-tucked" : ""} ${onRight ? "is-right" : ""}`}
    >
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble.id}
            className="mascot-bubble"
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <MessageCircle size={13} className="mascot-bubble__icon" aria-hidden="true" />
            <span aria-hidden="true">{typed}</span>
            <span className="sr-only" role="status">{bubble.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {ready && !bubble && (
        <button type="button" className="mascot-chat" onClick={onChat} aria-label="Talk to riff">
          <MessageCircle size={14} />
        </button>
      )}

      <button
        ref={btnRef}
        type="button"
        className="mascot"
        onClick={onPoke}
        aria-label="riff, the Fin logo. Click to poke it"
      >
        <span className="mascot__shadow" aria-hidden="true" />
        <canvas ref={canvasRef} aria-hidden="true" />
      </button>
    </div>
  );
}
