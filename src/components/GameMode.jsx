import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Diamond,
  Flag,
  Heart,
  Hourglass,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Star,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
  Sparkles,
  Hand,
  Gem,
} from "lucide-react";
import { STATIONS } from "../game/stations";
import { getPrefs, onPrefs, setMusic, setSfx, setVolume, sfx, startMusic, stopMusic } from "../game/audio";
import { GEM, GEMS } from "../game/gems";
import { hush, MIGHTY, speak, SPEAKERS, talkFor } from "../game/story";
import { lockScroll } from "../lib/smoothScroll";
import "../styles/game.css";

const EASE = [0.22, 1, 0.36, 1];
const POP = { type: "spring", stiffness: 420, damping: 22 };
const KEY = { best: "riff-best" };
const RANK = ["Explorer", "Pathfinder", "Time Keeper"];
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const isTouch = () => window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const readNum = (k) => {
  try {
    return Number(localStorage.getItem(k) || 0);
  } catch {
    return 0;
  }
};
const writeNum = (k, v) => {
  try {
    localStorage.setItem(k, String(v));
  } catch {
    /* private mode */
  }
};
// what the 3D world does in each phase of the UI
const WORLD_MODE = { title: "intro", count: "intro", play: "play", pause: "pause", result: "show", talk: "talk", travel: "talk", cine: "cine" };

/** A number that counts up to `to` (the results). */
function CountUp({ to, ms = 900, delay = 0 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + delay;
    const f = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      setV(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return v;
}

/** The thumb stick for touch screens: drag inside the ring to walk, far out to run. */
function Stick({ onMove }) {
  const ref = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef(null);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const R = r.width / 2;
    let x = (e.clientX - r.left - R) / R;
    let y = -(e.clientY - r.top - R) / R;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    setKnob({ x, y });
    onMove(x, y);
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      ref={ref}
      className="game-stick"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-hidden="true"
    >
      <span style={{ transform: `translate(${knob.x * 36}px, ${-knob.y * 36}px)` }} />
    </div>
  );
}

/**
 * "Explore like a game": Riff's 3D world (game/world.js) full screen, run like a game: a title
 * screen with the mission and the controls, a 3-2-1 countdown, the HUD (score and combo, shards,
 * hourglasses, hearts, the clock, the route with every stop), a pause menu, and at "Fin." the
 * results with stars and bonuses.
 */
export default function GameMode({ onExit }) {
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState("loading");
  const [failed, setFailed] = useState(false);
  const [count, setCount] = useState(3);
  const [near, setNear] = useState(null);
  const [stats, setStats] = useState(null);
  const [pops, setPops] = useState([]);
  const [banner, setBanner] = useState(null);
  const [flash, setFlash] = useState(null); // { at, kind: "hurt" | "white" }
  const [result, setResult] = useState(null);
  const [prefs, setPrefsState] = useState(getPrefs);
  const [best, setBest] = useState(() => readNum(KEY.best));
  const [stopsU, setStopsU] = useState(null);
  const [touch] = useState(isTouch);
  const playRef = useRef(null);
  const [bifrostTip, setBifrostTip] = useState(false); // the first seconds of play: where the Bifrost is
  const [talk, setTalk] = useState(null); // { id, script, at }: a conversation
  const [typed, setTyped] = useState({ key: null, n: 0 }); // how much of its line is shown
  const [dests, setDests] = useState([]); // where the Bifrost can go
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const pop = useCallback((text, kind = "") => {
    const id = Math.random();
    setPops((p) => [...p.slice(-4), { id, text, kind, x: Math.round((Math.random() - 0.5) * 120) }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
  }, []);
  const announce = useCallback((title, sub = "", kind = "", color = null) => setBanner({ id: Math.random(), title, sub, kind, color }), []);
  // a moment the camera holds on, then back to play (a new moment replaces the last)
  const cineTimer = useRef(0);
  const holdCine = useCallback((ms) => {
    clearTimeout(cineTimer.current);
    setPhase("cine");
    cineTimer.current = setTimeout(() => {
      if (phaseRef.current === "cine") setPhase("play");
    }, ms);
  }, []);

  useEffect(() => {
    if (!banner) return undefined;
    const id = setTimeout(() => setBanner(null), banner.kind === "mighty" ? 3600 : banner.kind === "door" || banner.kind === "realm" ? 3000 : 1900);
    return () => clearTimeout(id);
  }, [banner]);

  /* ---------- the world ---------- */
  useEffect(() => {
    lockScroll(true);
    let disposed = false;
    const off = onPrefs(setPrefsState);
    import("../game/world")
      .then(({ createWorld }) =>
        createWorld(canvasRef.current, {
          onNear: (n) => setNear(n),
          onProgress: (p) => setProgress(p),
          onStats: (s) => setStats(s),
          onEvent: (e) => {
            if (e.type === "shard") pop(e.combo > 1 ? `+${e.value} ×${e.combo}` : `+${e.value}`, e.combo > 2 ? "hot" : "");
            else if (e.type === "hourglass") announce(`Hourglass ${e.n}/${e.of}`, `+${e.value}`, "gold");
            else if (e.type === "boost") pop("Boost!", "boost");
            else if (e.type === "hit") {
              setFlash({ at: performance.now(), kind: "hurt" });
              pop("−1 ♥", "hurt");
            } else if (e.type === "down") {
              setFlash({ at: performance.now(), kind: "hurt" });
              announce("Out of hearts", "Back to the last checkpoint · −50", "hurt");
            } else if (e.type === "checkpoint") announce("Checkpoint!", `${e.n} — ${e.title} · +25`, "good");
            else if (e.type === "door") announce(e.year, e.what, "door");
            else if (e.type === "warp") {
              if (e.phase === "flash") setFlash({ at: performance.now(), kind: "white" });
              if (e.phase === "arrive")
                announce(
                  e.name,
                  e.task ?? (e.to === "realm" ? "Another realm" : "The Bifrost set you down"),
                  "realm",
                  e.to !== "main" && e.to !== "realm" ? GEM[e.to].color : null
                );
            } else if (e.type === "gauntlet") {
              if (e.worn) announce("The Gauntlet", "Six empty settings. The Bifrost will take you to the gems.", "gold");
              else pop("Put back", "locked");
            } else if (e.type === "talk") {
              const script = talkFor(e.id, e.q);
              if (script) {
                setTalk({ id: e.id, script, at: script.start });
                setPhase("talk");
              }
            } else if (e.type === "rune") pop(`${e.what} ${e.n}/${e.of}`, "realm");
            else if (e.type === "free") announce(`The ${GEM[e.id].name} gem is free`, "Go and take it", "gold", GEM[e.id].color);
            else if (e.type === "illusion") {
              setFlash({ at: performance.now(), kind: "hurt" });
              pop("An illusion", "hurt");
            } else if (e.type === "gem") {
              setFlash({ at: performance.now(), kind: "white" });
              announce(`The ${GEM[e.id].name} gem`, `${e.n} of 6 set in the Gauntlet`, "gem", GEM[e.id].color);
            } else if (e.type === "five") announce("Five gems", "One is left. It waits on the Peak of Mist.", "realm", GEM.soul.color);
            else if (e.type === "mighty") {
              // the first snap: Riff says it once, then the snap comes
              sfx.mighty();
              speak(MIGHTY, "mighty");
              announce(MIGHTY, "", "mighty");
              holdCine(4200);
            } else if (e.type === "hint" || e.type === "carry") pop(e.text ?? "You carry the fire", "realm");
            else if (e.type === "wrong" || e.type === "out") {
              if (e.type === "wrong") setFlash({ at: performance.now(), kind: "hurt" });
              pop(e.text, "hurt");
            } else if (e.type === "sacrifice") {
              setFlash({ at: performance.now(), kind: "hurt" });
              announce("An eye, for the Soul gem", "", "dust");
            } else if (e.type === "complete") {
              // the Soul gem is set: the moment on the peak ends a little after
              holdCine(1300);
              setTimeout(() => announce("The Gauntlet is complete", "Six gems. Press F, or tap Snap.", "gold"), 1300);
            } else if (e.type === "snap") {
              if (e.phase === "snap") {
                setFlash({ at: performance.now(), kind: "white" });
                announce("Snap.", "", "dust");
              } else if (e.phase === "dust") announce("Everything turned to dust", "Snap again to bring it back", "dust");
              else if (e.phase === "whole") announce("It’s all back", "", "good");
            }
            else if (e.type === "finish") {
              const prev = readNum(KEY.best);
              if (e.score > prev) writeNum(KEY.best, e.score);
              setBest(Math.max(prev, e.score));
              setResult({ ...e, record: e.score > prev });
              announce("Fin.", "You reached the end of the path", "finish");
              setTimeout(() => setPhase("result"), 1500);
            }
          },
        })
      )
      .then((w) => {
        if (disposed) return w.dispose();
        worldRef.current = w;
        if (import.meta.env.DEV) window.__riff = { api: w, ...w.debug };
        setStopsU(w.stopsU);
        setPhase("title");
        startMusic("game");
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      off();
      stopMusic();
      hush();
      clearTimeout(cineTimer.current);
      if (import.meta.env.DEV && window.__riff?.api === worldRef.current) delete window.__riff;
      worldRef.current?.dispose();
      worldRef.current = null;
      lockScroll(false);
    };
  }, [pop, announce, holdCine]);

  // the world follows the UI
  useEffect(() => {
    if (WORLD_MODE[phase]) worldRef.current?.setMode(WORLD_MODE[phase]);
  }, [phase]);

  /* ---------- 3, 2, 1, go ---------- */
  useEffect(() => {
    if (phase !== "count") return undefined;
    sfx.beep(count === 0);
    const id = setTimeout(
      () => {
        if (count > 0) setCount(count - 1);
        else {
          worldRef.current?.start();
          setPhase("play");
        }
      },
      count > 0 ? 700 : 450
    );
    return () => clearTimeout(id);
  }, [phase, count]);

  const begin = useCallback(() => {
    sfx.click();
    setCount(3);
    setPhase("count");
  }, []);

  // a hidden tab pauses the run
  useEffect(() => {
    const onVis = () => document.hidden && phaseRef.current === "play" && setPhase("pause");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /* ---------- acting at a stop ---------- */
  const act = useCallback(() => {
    if (!near) return;
    const { station, screen } = near;
    const w = worldRef.current;
    if (station.action === "travel") {
      sfx.click();
      setDests(w?.destinations() ?? []);
      return void setPhase("travel");
    }
    if (station.action === "talk") return void w?.talk(station.talk);
    if (station.action === "wear") return void w?.wear();
    if (station.action === "unwear") return void w?.unwear();
    const href = screen?.href ?? station.href;
    w?.emote("ThumbsUp");
    sfx.click();
    if (href?.startsWith("mailto:")) window.location.href = href;
    else if (href) window.open(href, "_blank", "noopener,noreferrer");
    else if (station.go) onExit(station.go);
  }, [near, onExit]);

  const again = () => {
    sfx.click();
    setResult(null);
    worldRef.current?.restart();
    setCount(3);
    setPhase("count");
  };
  const roam = () => {
    sfx.click();
    setPhase("play");
  };
  const teleport = (i) => {
    if (worldRef.current?.teleport(i)) sfx.click();
    else pop("Reach it first", "locked");
  };

  /* ---------- the Bifrost: where to ---------- */
  const go = useCallback((id) => {
    const w = worldRef.current;
    if (!w) return;
    w.setMode("play");
    if (w.travel(id)) {
      sfx.click();
      setPhase("play");
    } else w.setMode("talk");
  }, []);

  /* ---------- a talk ---------- */
  const line = talk ? talk.script.lines[talk.at] : null;
  const lineKey = talk ? `${talk.id}:${talk.at}` : null;
  const shown = typed.key === lineKey ? typed.n : 0;
  const full = Boolean(line) && shown >= line.text.length;
  useEffect(() => {
    if (!line) return undefined;
    speak(line.text, line.who);
    let n = 0;
    const id = setInterval(() => {
      n = Math.min(line.text.length, n + 2);
      setTyped({ key: lineKey, n });
      if (n >= line.text.length) clearInterval(id);
    }, 22);
    return () => clearInterval(id);
  }, [line, lineKey]);
  const endTalk = useCallback(
    (result) => {
      hush();
      setTalk(null);
      const r = worldRef.current?.endTalk(result);
      if (r === "cine") holdCine(8000);
      else setPhase("play");
    },
    [holdCine]
  );
  const nextLine = useCallback(() => {
    if (!line || line.choices) return;
    if (!full) return void setTyped({ key: lineKey, n: line.text.length });
    sfx.click();
    if (line.next) setTalk((t) => ({ ...t, at: line.next }));
    else endTalk(line.end ?? null);
  }, [line, lineKey, full, endTalk]);
  const choose = useCallback(
    (c) => {
      sfx.click();
      if (c.to) setTalk((t) => ({ ...t, at: c.to }));
      else endTalk(c.end ?? null);
    },
    [endTalk]
  );

  // the first run: for a few seconds, a word on the Bifrost (it stands just off to the left)
  const tipShown = useRef(false);
  useEffect(() => {
    if (phase !== "play" || tipShown.current) return undefined;
    tipShown.current = true;
    setBifrostTip(true);
    const id = setTimeout(() => setBifrostTip(false), 9000);
    return () => clearTimeout(id);
  }, [phase]);

  // the title screen: Play takes the focus (Enter starts the run), without scrolling its panel
  useEffect(() => {
    if (phase === "title" && !touch) playRef.current?.focus({ preventScroll: true });
  }, [phase, touch]);

  /* ---------- keys ---------- */
  useEffect(() => {
    const onKey = (e) => {
      const p = phaseRef.current;
      const onButton = e.target instanceof HTMLElement && e.target.closest("button, a");
      if (p === "title" && (e.key === "Enter" || e.key === " ") && !onButton) {
        e.preventDefault();
        begin();
      } else if (p === "play") {
        if (e.key === "Escape" || e.key === "p" || e.key === "P") setPhase("pause");
        else if ((e.key === "e" || e.key === "E" || e.key === "Enter") && !onButton) act();
        else if (e.key === "m" || e.key === "M") setMusic(!getPrefs().music);
        else if (e.key === "f" || e.key === "F") worldRef.current?.snap();
      } else if (p === "pause" && (e.key === "Escape" || e.key === "p" || e.key === "P")) setPhase("play");
      else if (p === "talk") {
        if ((e.key === "e" || e.key === "E" || e.key === "Enter" || e.key === " ") && !onButton) {
          e.preventDefault();
          nextLine();
        } else if (/^[1-9]$/.test(e.key) && line?.choices?.[Number(e.key) - 1] && full) choose(line.choices[Number(e.key) - 1]);
      } else if (p === "travel") {
        if (e.key === "Escape") setPhase("play");
        else if (/^[1-9]$/.test(e.key)) {
          const d = dests[Number(e.key) - 1];
          if (d?.open && !d.here) go(d.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, begin, nextLine, choose, line, full, dests, go]);

  // a mouse click should not leave a button focused (Space would press it again instead of jumping)
  const dropFocus = (e) => {
    if (e.pointerType === "mouse" && e.target instanceof HTMLElement && e.target.closest("button")) {
      requestAnimationFrame(() => document.activeElement?.blur?.());
    }
  };

  const s = near?.station;
  const sc = near?.screen;
  const actionLabel = sc ? `Open ${sc.title}` : s?.actionLabel ?? s?.hrefLabel ?? (s?.go ? "Read more on the site" : null);
  const playing = phase === "play";
  const hud = phase === "play" || phase === "pause";
  const ended = stats?.ended;

  // where Riff is on the route bar: between the stops he is between
  let routeAt = 0;
  if (stopsU && stats) {
    const u = stats.along;
    const n = stopsU.length - 1;
    let i = 0;
    while (i < n - 1 && u > stopsU[i + 1]) i++;
    const f = Math.max(0, Math.min(1, (u - stopsU[i]) / (stopsU[i + 1] - stopsU[i] || 1)));
    routeAt = ((i + f) / n) * 100;
  }
  const visited = new Set(stats?.visited ?? [0]);

  return (
    <motion.div
      className={`game ${touch ? "is-touch" : ""} is-${phase}`}
      role="application"
      aria-label="Riff’s world: walk through Abdullah Al Rifat’s work"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4 } }}
      onPointerUp={dropFocus}
    >
      <canvas ref={canvasRef} className="game__canvas" />

      {/* the flash: red for a hit, white for the Bifrost and the snap */}
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash.at}
            className={`game-flash is-${flash.kind}`}
            initial={{ opacity: flash.kind === "white" ? 1 : 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: flash.kind === "white" ? 1.1 : 0.7 }}
            onAnimationComplete={() => setFlash(null)}
          />
        )}
      </AnimatePresence>

      {/* ---------- HUD ---------- */}
      {hud && stats && (
        <div className="ghud">
          <div className="ghud__left">
            <div className="ghud-score">
              <span>Score</span>
              <b key={stats.score} className="ghud-bump">
                {String(stats.score).padStart(5, "0")}
              </b>
              {stats.combo > 1 && (
                <i className="ghud-combo">
                  ×{stats.combo}
                  <em style={{ transform: `scaleX(${stats.comboLeft})` }} />
                </i>
              )}
            </div>
            <div className="ghud-chips">
              <span className="ghud-chip" title="Time shards">
                <Diamond size={15} className="ic-shard" aria-hidden="true" />
                <b>{stats.shards}</b>/{stats.totalShards}
                <em style={{ transform: `scaleX(${stats.totalShards ? stats.shards / stats.totalShards : 0})` }} />
              </span>
              <span className="ghud-chip" title="Gold hourglasses">
                <Hourglass size={15} className="ic-gold" aria-hidden="true" />
                <b>{stats.hourglasses}</b>/{stats.totalHourglasses}
              </span>
              <span key={`h${stats.hearts}`} className="ghud-chip ghud-hearts" aria-label={`${stats.hearts} hearts`}>
                {[0, 1, 2].map((i) => (
                  <Heart key={i} size={16} className={i < stats.hearts ? "is-full" : ""} aria-hidden="true" />
                ))}
              </span>
              <span className="ghud-chip" title="Time">
                <Timer size={15} aria-hidden="true" />
                {clock(stats.time)}
              </span>
              {stats.boosting && (
                <span className="ghud-chip is-boost">
                  <Zap size={15} aria-hidden="true" /> Boost
                </span>
              )}
              {stats.realm && (
                <span className="ghud-chip is-realm">
                  <Sparkles size={14} aria-hidden="true" /> {stats.placeName}
                </span>
              )}
              {(stats.worn || stats.gems.length > 0) && (
                <span className="ghud-chip ghud-gems" title="Gems set in the Gauntlet" aria-label={`${stats.gems.length} of 6 gems`}>
                  {GEMS.map((g) => (
                    <i key={g.id} className={stats.gems.includes(g.id) ? "is-on" : ""} style={{ "--gem": g.color }} />
                  ))}
                  <b>{stats.gems.length}</b>/6
                </span>
              )}
              {ended && (
                <span className="ghud-chip is-done">
                  <Flag size={14} aria-hidden="true" /> Run complete
                </span>
              )}
            </div>
          </div>

          <nav className="ghud-route" aria-label="The route: jump to a stop you have reached">
            <div className="ghud-route__track">
              <i style={{ width: `${routeAt}%` }} />
            </div>
            {STATIONS.map((st, i) => (
              <button
                key={st.id}
                type="button"
                className={`ghud-route__stop ${visited.has(i) ? "is-done" : "is-locked"} ${s?.id === st.id ? "is-here" : ""}`}
                style={{ left: `${(i / (STATIONS.length - 1)) * 100}%` }}
                onClick={() => teleport(i)}
                aria-label={`${st.n} ${st.title}${visited.has(i) ? "" : " (not reached yet)"}`}
              >
                {visited.has(i) ? <Check size={11} aria-hidden="true" /> : <Lock size={10} aria-hidden="true" />}
                <span>
                  {st.n} {st.title}
                </span>
              </button>
            ))}
            {!stats.realm && <span className="ghud-route__me" style={{ left: `${routeAt}%` }} aria-hidden="true" />}
          </nav>

          <div className="ghud__right">
            <button
              type="button"
              className={`ghud-btn ${prefs.music ? "" : "is-off"}`}
              onClick={() => setMusic(!prefs.music)}
              aria-pressed={prefs.music}
              title="Music (M)"
            >
              <Music size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`ghud-btn ${prefs.sfx ? "" : "is-off"}`}
              onClick={() => setSfx(!prefs.sfx)}
              aria-pressed={prefs.sfx}
              title="Sound effects"
            >
              <Sparkles size={17} aria-hidden="true" />
            </button>
            <label className="ghud-vol" title="Volume">
              {prefs.volume > 0 ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={prefs.volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                style={{ "--v": prefs.volume }}
              />
            </label>
            <button type="button" className="ghud-btn is-pause" onClick={() => setPhase("pause")} title="Pause (P / Esc)">
              <Pause size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* where the Bifrost is, for the first seconds */}
      <AnimatePresence>
        {bifrostTip && phase === "play" && (
          <motion.p
            className="g-tip"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4 }}
            role="status"
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>
              <b>The Bifrost</b> is on your left, by the start: step on it to travel to another realm
            </span>
          </motion.p>
        )}
      </AnimatePresence>

      {/* score pops */}
      <div className="game-pops" aria-hidden="true">
        <AnimatePresence>
          {pops.map((p) => (
            <motion.span
              key={p.id}
              className={`game-pop ${p.kind ? `is-${p.kind}` : ""}`}
              style={{ x: p.x }}
              initial={{ opacity: 0, y: 20, scale: 0.6 }}
              animate={{ opacity: 1, y: -30, scale: 1 }}
              exit={{ opacity: 0, y: -60 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              {p.text}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* banners: checkpoints, hourglasses, time doors, gems, the finish */}
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            className={`game-banner is-${banner.kind || "plain"}`}
            style={banner.color ? { "--gem": banner.color } : undefined}
            initial={{ opacity: 0, scale: 0.6, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            exit={{ opacity: 0, scale: 1.1, transition: { duration: 0.2 } }}
            transition={POP}
            aria-live="polite"
          >
            {banner.kind === "door" && <span className="game-banner__k">Through the door —</span>}
            <b>{banner.title}</b>
            {banner.sub && <span>{banner.sub}</span>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* the stop you stand at */}
      <AnimatePresence>
        {playing && s && (
          <motion.section
            key={near.key}
            className="game-card"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, transition: { duration: 0.2 } }}
            transition={{ duration: 0.4, ease: EASE }}
            aria-live="polite"
          >
            <span className="game-card__n">
              {s.n} — {s.title}
            </span>
            <h2>{sc ? sc.title : s.title}</h2>
            <p>{sc ? sc.kicker : s.text}</p>
            {!sc && (s.milestones || s.trophies) && (
              <ul>
                {(s.milestones || s.trophies).map(([y, w]) => (
                  <li key={w}>
                    <b>{y}</b> {w}
                  </li>
                ))}
              </ul>
            )}
            {!sc && s.facts && (
              <ul>
                {s.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            {actionLabel && (
              <button type="button" className="g-btn is-small" onClick={act}>
                {!touch && <kbd>E</kbd>} {actionLabel} <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* ---------- the title screen ---------- */}
      <AnimatePresence>
        {phase === "title" && (
          <motion.div
            className="g-panel g-title"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <h1 className="g-logo">
              <span>Riff’s</span>
              <b>World</b>
            </h1>
            <p className="g-title__lede">A walk through Abdullah Al Rifat’s work, one stop per chapter. Help Riff reach Fin.</p>
            <ul className="g-missions">
              <li>
                <Diamond size={18} className="ic-shard" aria-hidden="true" />
                <span>
                  <b>Collect time shards.</b> Grab them quickly in a row for a combo, up to ×5.
                </span>
              </li>
              <li>
                <Hourglass size={18} className="ic-gold" aria-hidden="true" />
                <span>
                  <b>Find 5 gold hourglasses.</b> They hide a little off the path.
                </span>
              </li>
              <li>
                <Heart size={18} className="ic-heart" aria-hidden="true" />
                <span>
                  <b>Dodge</b> barrels, pendulums, time rifts and sweepers. You have 3 hearts.
                </span>
              </li>
              <li>
                <Zap size={18} className="ic-boost" aria-hidden="true" />
                <span>
                  <b>Ride the boost pads</b> and reach <b>Fin.</b>
                </span>
              </li>
              <li>
                <Sparkles size={18} className="ic-realm" aria-hidden="true" />
                <span>
                  <b>Take the Bifrost</b> by the start to travel to another realm, then find the six gems for the Gauntlet.
                </span>
              </li>
            </ul>
            {touch ? (
              <p className="g-controls">Drag the stick to walk, push it to the edge to run. Tap Jump to jump.</p>
            ) : (
              <p className="g-controls">
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>E</kbd> open · <kbd>P</kbd> pause
              </p>
            )}
            <div className="g-title__foot">
              <button type="button" className="g-btn is-big" onClick={begin} ref={playRef}>
                <Play size={20} aria-hidden="true" /> Play
              </button>
              {best > 0 && <span className="g-best">Best · {best} pts</span>}
            </div>
            <button type="button" className="g-link" onClick={() => onExit(null)}>
              View the website normally <X size={14} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- 3, 2, 1, go ---------- */}
      <AnimatePresence>
        {phase === "count" && (
          <motion.div
            key={count}
            className={`g-count ${count === 0 ? "is-go" : ""}`}
            initial={{ opacity: 0, scale: 2.2 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={POP}
            aria-live="assertive"
          >
            {count > 0 ? count : "Go!"}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- pause ---------- */}
      <AnimatePresence>
        {phase === "pause" && (
          <motion.div className="g-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="g-panel g-pause"
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={POP}
              role="dialog"
              aria-label="Paused"
            >
              <h2 className="g-head">Paused</h2>
              <div className="g-menu">
                <button type="button" className="g-btn" onClick={() => setPhase("play")} autoFocus>
                  <Play size={17} aria-hidden="true" /> Resume
                </button>
                <button type="button" className="g-btn is-alt" onClick={again}>
                  <RotateCcw size={17} aria-hidden="true" /> Restart the run
                </button>
                <div className="g-toggles">
                  <button type="button" className={`g-toggle ${prefs.music ? "is-on" : ""}`} onClick={() => setMusic(!prefs.music)} aria-pressed={prefs.music}>
                    <Music size={15} aria-hidden="true" /> Music {prefs.music ? "on" : "off"}
                  </button>
                  <button type="button" className={`g-toggle ${prefs.sfx ? "is-on" : ""}`} onClick={() => setSfx(!prefs.sfx)} aria-pressed={prefs.sfx}>
                    <Sparkles size={15} aria-hidden="true" /> Effects {prefs.sfx ? "on" : "off"}
                  </button>
                </div>
                <label className="g-volume">
                  {prefs.volume > 0 ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                  <span>Volume</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={prefs.volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    style={{ "--v": prefs.volume }}
                  />
                  <b>{Math.round(prefs.volume * 100)}%</b>
                </label>
                <button type="button" className="g-link" onClick={() => onExit(null)}>
                  View the website normally <X size={14} aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- the results ---------- */}
      <AnimatePresence>
        {phase === "result" && result && (
          <motion.div
            className="g-panel g-result"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
            transition={{ duration: 0.6, ease: EASE }}
            role="dialog"
            aria-label="Your run"
          >
            <div className="g-stars" aria-label={`${result.stars.filter(Boolean).length} of 3 stars`}>
              {result.stars.map((on, i) => (
                <motion.span
                  key={i}
                  className={on ? "is-on" : ""}
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ ...POP, delay: 0.3 + i * 0.25 }}
                >
                  <Star size={i === 1 ? 46 : 36} aria-hidden="true" />
                </motion.span>
              ))}
            </div>
            <span className="g-result__rank">{RANK[result.stars.filter(Boolean).length - 1]}</span>
            <h2 className="g-head">{result.record ? "New best!" : "You made it!"}</h2>
            <div className="g-result__score">
              <CountUp to={result.score} delay={600} /> <small>pts</small>
            </div>
            <ul className="g-starlist">
              <li className="is-on">
                <Star size={13} aria-hidden="true" /> Reach Fin.
              </li>
              <li className={result.stars[1] ? "is-on" : ""}>
                <Star size={13} aria-hidden="true" /> Collect 70% of the shards
              </li>
              <li className={result.stars[2] ? "is-on" : ""}>
                <Star size={13} aria-hidden="true" /> Every hourglass, at most one hit
              </li>
            </ul>
            <dl className="g-result__stats">
              <div>
                <dt>Shards</dt>
                <dd>
                  {result.shards}/{result.totalShards}
                </dd>
              </div>
              <div>
                <dt>Hourglasses</dt>
                <dd>
                  {result.hourglasses}/{result.totalHourglasses}
                </dd>
              </div>
              <div>
                <dt>Best combo</dt>
                <dd>×{result.bestCombo || 1}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{clock(result.time)}</dd>
              </div>
              <div>
                <dt>Hits</dt>
                <dd>{result.hits}</dd>
              </div>
              <div>
                <dt>Best</dt>
                <dd>{best}</dd>
              </div>
            </dl>
            {result.bonuses.length > 0 && (
              <ul className="g-bonuses">
                {result.bonuses.map(([label, v]) => (
                  <li key={label}>
                    {label} <b>+{v}</b>
                  </li>
                ))}
              </ul>
            )}
            <div className="g-result__more">
              <button type="button" className="g-btn is-big" onClick={again}>
                <RotateCcw size={18} aria-hidden="true" /> Play again
              </button>
              <button type="button" className="g-btn is-alt" onClick={roam}>
                Keep exploring
              </button>
            </div>
            <button type="button" className="g-link" onClick={() => onExit(null)}>
              View the website normally <X size={14} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>


      {/* ---------- a talk ---------- */}
      <AnimatePresence>
        {phase === "talk" && line && (
          <motion.div
            key={talk.id}
            className={`g-talk is-${line.who}`}
            style={{ "--who": SPEAKERS[line.who].color }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20, transition: { duration: 0.2 } }}
            transition={{ duration: 0.45, ease: EASE }}
            role="dialog"
            aria-label={`Talking with ${SPEAKERS[talk.id].name}`}
          >
            <span className="g-talk__who">
              <i aria-hidden="true" /> {SPEAKERS[line.who].name}
            </span>
            <p className="g-talk__text" aria-live="polite">
              {line.text.slice(0, shown)}
              <span className="g-talk__rest" aria-hidden="true">
                {line.text.slice(shown)}
              </span>
            </p>
            {line.choices ? (
              <div className="g-talk__choices">
                {line.choices.map((c, i) => (
                  <button key={c.label} type="button" className="g-talk__choice" onClick={() => choose(c)} autoFocus={i === 0}>
                    {!touch && <kbd>{i + 1}</kbd>} {c.label}
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" className="g-talk__next" onClick={nextLine}>
                {full ? (line.next ? "Next" : "Close") : "Skip"} {!touch && <kbd>E</kbd>}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === "travel" && (
          <motion.div className="g-dim is-soft" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="g-panel g-travel"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={POP}
              role="dialog"
              aria-label="Where should the Bifrost take you?"
            >
              <h2 className="g-head">Where to?</h2>
              <p className="g-travel__lede">The Bifrost goes wherever you choose. A gem waits in each world.</p>
              <ul className="g-travel__list">
                {dests.map((d, i) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={`g-dest ${d.here ? "is-here" : ""} ${d.done ? "is-done" : ""} ${d.color ? "is-gem" : ""}`}
                      style={d.color ? { "--gem": d.color } : undefined}
                      disabled={!d.open || d.here}
                      onClick={() => go(d.id)}
                    >
                      {!touch && <kbd>{i + 1}</kbd>}
                      <i className="g-dest__mark" aria-hidden="true">
                        {d.color ? <Gem size={15} /> : <Sparkles size={15} />}
                      </i>
                      <span className="g-dest__name">
                        <b>{d.name}</b>
                        <small>{d.here ? "You are here" : d.open ? d.sub : d.why}</small>
                      </span>
                      {d.done ? <Check size={15} aria-hidden="true" /> : !d.open ? <Lock size={14} aria-hidden="true" /> : null}
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="g-link" onClick={() => setPhase("play")}>
                Stay here <X size={14} aria-hidden="true" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- the Gauntlet's button: once all six gems are set ---------- */}
      <AnimatePresence>
        {playing && stats?.worn && stats.gems.length === 6 && (
          <motion.button
            type="button"
            className={`g-snap ${stats.dust !== "whole" ? "is-undo" : ""}`}
            onClick={() => worldRef.current?.snap()}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={POP}
          >
            <Hand size={20} aria-hidden="true" />
            <span>{stats.dust !== "whole" ? "Undo the snap" : "Snap"}</span>
            {!touch && <kbd>F</kbd>}
          </motion.button>
        )}
      </AnimatePresence>

      {/* ---------- controls ---------- */}
      {!touch && playing && (
        <p className="game__keys">
          <kbd>WASD</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>E</kbd> open · <kbd>P</kbd> pause
          {stats?.gems.length === 6 && (
            <>
              {" "}
              · <kbd>F</kbd> snap
            </>
          )}
        </p>
      )}
      {touch && playing && (
        <>
          <Stick onMove={(x, y) => worldRef.current?.setStick(x, y)} />
          <div className="game-pads">
            {near && actionLabel && (
              <button type="button" className="is-act" onClick={act}>
                Open
              </button>
            )}
            <button type="button" className="is-jump" onPointerDown={() => worldRef.current?.jump()}>
              Jump
            </button>
          </div>
        </>
      )}

      <AnimatePresence>
        {phase === "loading" && (
          <motion.div className="game__loading" exit={{ opacity: 0, transition: { duration: 0.5 } }}>
            {failed ? (
              <>
                <p>Riff’s world needs WebGL, which this browser can’t give it.</p>
                <button type="button" className="g-btn" onClick={() => onExit(null)}>
                  View the website normally
                </button>
              </>
            ) : (
              <>
                <span className="game__loading-n">{String(Math.round(progress * 100)).padStart(2, "0")}%</span>
                <p>Building Riff’s world…</p>
                <i className="game__loading-bar">
                  <em style={{ transform: `scaleX(${progress})` }} />
                </i>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
