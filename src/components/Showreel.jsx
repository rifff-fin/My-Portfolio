import React, { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import Clip from "./Clip";
import FinMark from "./FinMark";
import { PROJECTS } from "../data/projects";
import { gsap } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import tvc from "../assets/work/versa-tvc.mp4";
import tvcPoster from "../assets/work/versa-tvc.webp";
import "../styles/showreel.css";

// the channels in the order Rifat chose; VERSA is a real TV ad, the AI-made product film (it has sound)
const VERSA = { id: "versa-tvc", title: "VERSA · TVC", kicker: "Product film, made with AI", video: tvc, image: tvcPoster, sound: true, go: "projects" };
const CHANNELS = ["stepupbd", VERSA, "moons-wardrobe", "fin-projukti", "sprenia", "artographica"]
  .map((c) => (typeof c === "string" ? PROJECTS.find((p) => p.id === c) : c))
  .filter(Boolean);
const pad = (n) => String(n).padStart(2, "0");

/**
 * On air: a retro widescreen TV (all CSS) playing the live sites, one channel each, after the
 * TV on digitalpanda.com. It rises out of the dark as you come to it, switches on (a line of
 * light opens into the picture) once it is well in view, and only then starts on its first
 * channel. Turn the dial (or the arrows) to change channel; between channels the screen fills
 * with static.
 */
export default function Showreel() {
  const reduced = useReduced();
  const rootRef = useRef(null);
  const noiseRef = useRef(null);
  const tvRef = useRef(null);
  const inView = useInView(rootRef, { margin: "0px 0px -20% 0px" });
  // switched on once, when the set is well in view; the picture comes up as the light opens
  const near = useInView(tvRef, { once: true, margin: "-22% 0px -22% 0px" });
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (reduced) return setLive(true);
    if (!near) return undefined;
    const id = setTimeout(() => setLive(true), 650);
    return () => clearTimeout(id);
  }, [near, reduced]);

  // out of the dark: the title and the set fade up as the section comes in
  useEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        [".reel__head", ".tv"],
        { autoAlpha: 0, y: 70 },
        { autoAlpha: 1, y: 0, ease: "none", stagger: 0.08, scrollTrigger: { trigger: rootRef.current, start: "top 98%", end: "top 30%", scrub: true } }
      );
    }, rootRef);
    return () => ctx.revert();
  }, [reduced]);
  const [ch, setCh] = useState(0);
  const [osd, setOsd] = useState(true);
  const [turns, setTurns] = useState(0); // the dial's clicks, so it keeps turning one way
  const [sound, setSound] = useState(false);

  // static between channels
  const burst = useCallback(() => {
    const c = noiseRef.current;
    if (!c || reduced) return;
    const g = c.getContext("2d");
    const img = g.createImageData(c.width, c.height);
    const end = performance.now() + 380;
    c.style.opacity = "1";
    const draw = () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      if (performance.now() < end) requestAnimationFrame(draw);
      else c.style.opacity = "0";
    };
    draw();
  }, [reduced]);

  const tune = useCallback(
    (dir) => {
      burst();
      setTurns((t) => t + dir);
      setCh((c) => (c + dir + CHANNELS.length) % CHANNELS.length);
      setOsd(true);
      setSound(false);
    },
    [burst]
  );

  // the on-screen channel label shows for a moment after each change
  useEffect(() => {
    setOsd(true);
    const id = setTimeout(() => setOsd(false), 2600);
    return () => clearTimeout(id);
  }, [ch, live]);

  // channel surfing on its own while you watch (motion on), but not while the sound is up
  useEffect(() => {
    if (!inView) setSound(false);
    if (reduced || !inView || sound || !live) return undefined;
    const id = setInterval(() => tune(1), 9000);
    return () => clearInterval(id);
  }, [reduced, inView, tune, ch, sound, live]);

  const p = CHANNELS[ch];

  return (
    <div className="reel" ref={rootRef}>
      <div className="reel__head">
        <span className="reel__eyebrow">On air —</span>
        <h2 className="reel__title">
          Tune in<span className="sq" aria-hidden="true" />
        </h2>
        <p className="reel__lede">
          A few channels of live work. Turn the dial, or let it surf.
        </p>
      </div>

      <div className="reel__pin">
        <div className={`tv ${near || reduced ? "is-on" : ""}`} ref={tvRef}>
          <div className="tv__body">
            <div className="tv__bezel">
              <div className="tv__screen">
                <Clip
                  key={p.id}
                  className="tv__video"
                  src={p.video}
                  poster={p.image}
                  label={`${p.title}, screen recording`}
                  play={(!reduced || sound) && inView && live}
                  controls={reduced && !p.sound}
                  muted={!sound}
                />
                <canvas ref={noiseRef} className="tv__static" width="160" height="110" aria-hidden="true" />
                <span className="tv__scan" aria-hidden="true" />
                <span className="tv__glass" aria-hidden="true" />
                <span className="tv__power" aria-hidden="true" />
                <span className={`tv__osd ${osd && live ? "is-on" : ""}`} aria-hidden="true">
                  CH {pad(ch + 1)}
                  <b>{p.title}</b>
                </span>
              </div>
            </div>

            <div className="tv__panel">
              <span className="tv__brand">
                <FinMark className="tv__mark" /> AR · 26
              </span>
              <span className="tv__led" aria-live="polite" aria-label={`Channel ${ch + 1}: ${p.title}`}>
                {pad(ch + 1)}
              </span>
              <button
                type="button"
                className="tv__dial"
                onClick={() => tune(1)}
                aria-label="Next channel"
                style={{ transform: `rotate(${turns * 36}deg)` }}
              >
                <i />
              </button>
              <span className="tv__knobs">
                <button type="button" onClick={() => tune(-1)} aria-label="Previous channel">
                  <ChevronLeft size={14} />
                </button>
                <button type="button" onClick={() => tune(1)} aria-label="Next channel">
                  <ChevronRight size={14} />
                </button>
              </span>
              {p.sound ? (
                <button
                  type="button"
                  className={`tv__grille is-sound ${sound ? "is-on" : ""}`}
                  onClick={() => setSound((v) => !v)}
                  aria-pressed={sound}
                  aria-label={sound ? "Sound off" : "Sound on: this channel is a TV ad with a soundtrack"}
                >
                  <span className="tv__sound">
                    {sound ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
                    {sound ? "On" : "Sound"}
                  </span>
                </button>
              ) : (
                <span className="tv__grille" aria-hidden="true" />
              )}
            </div>
          </div>
          <span className="tv__feet" aria-hidden="true">
            <i />
            <i />
          </span>
        </div>

        <div className="reel__caption">
          <span className="reel__ch">Channel {pad(ch + 1)} / {pad(CHANNELS.length)}</span>
          <strong>{p.title}</strong>
          <span>{p.kicker}</span>
          {p.liveUrl && (
            <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">
              Visit <ArrowUpRight size={13} />
            </a>
          )}
          {p.sound && (
            <a href="#work-reel" onClick={(e) => { e.preventDefault(); document.getElementById("work-reel")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>
              In the work ↓
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
