import React, { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import wide from "../assets/work/versa-tvc.mp4";
import widePoster from "../assets/work/versa-tvc.webp";
import tall from "../assets/work/versa-tvc-vertical.mp4";
import tallPoster from "../assets/work/versa-tvc-vertical.webp";
import { useReduced } from "../lib/motionPref";
import "../styles/film.css";

const t = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * The film: "Meet VERSA", a 30-second product TVC made with AI for the client (LANGLOK, now
 * Sprénia). It previews muted while on screen; "Play with sound" starts it from the top with
 * its soundtrack. Phones held upright get the vertical cut.
 */
export default function AdFilm() {
  const reduced = useReduced();
  const boxRef = useRef(null);
  const vRef = useRef(null);
  const inView = useInView(boxRef, { margin: "0px 0px -15% 0px" });
  const [vertical] = useState(() => window.matchMedia("(max-width: 700px) and (orientation: portrait)").matches);
  const [mode, setMode] = useState("preview"); // "preview" (muted loop) | "watch" (with sound)
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState({ now: 0, len: 30 });

  // the muted preview plays while the film is on screen (motion on); watching pauses off screen
  useEffect(() => {
    const v = vRef.current;
    if (!v) return;
    if (mode === "preview") {
      v.muted = true;
      if (inView && !reduced) v.play().catch(() => {});
      else v.pause();
    } else if (!inView) v.pause();
  }, [inView, reduced, mode]);

  const watch = () => {
    const v = vRef.current;
    setMode("watch");
    v.currentTime = 0;
    v.loop = false;
    v.muted = false;
    setMuted(false);
    v.play().catch(() => {});
  };
  const toggle = () => {
    const v = vRef.current;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const seek = (e) => {
    const v = vRef.current;
    const r = e.currentTarget.getBoundingClientRect();
    v.currentTime = ((e.clientX - r.left) / r.width) * (v.duration || 30);
  };
  const full = () => {
    const v = vRef.current;
    if (v.webkitEnterFullscreen && !document.fullscreenEnabled) v.webkitEnterFullscreen();
    else boxRef.current.requestFullscreen?.();
  };

  return (
    <article className="film" id="project-film" aria-labelledby="film-title">
      <header className="film__head">
        <span className="film__eyebrow">Film · made with AI</span>
        <h3 className="film__title" id="film-title">
          Meet VERSA<span className="sq" aria-hidden="true" />
        </h3>
        <p className="film__lede">
          A 30-second product TVC for VERSA natural drinking water, made with AI: written, generated and edited at Fin
          Projukti for the client, LANGLOK (now Sprénia).
        </p>
        <dl className="film__meta">
          <div>
            <dt>Client</dt>
            <dd>LANGLOK, now Sprénia</dd>
          </div>
          <div>
            <dt>Product</dt>
            <dd>VERSA water</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>0:30, with sound</dd>
          </div>
        </dl>
      </header>

      <div className={`film__screen ${vertical ? "is-tall" : ""} ${mode === "watch" ? "is-watching" : ""}`} ref={boxRef}>
        <video
          ref={vRef}
          src={vertical ? tall : wide}
          poster={vertical ? tallPoster : widePoster}
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setMode("preview");
            vRef.current.loop = true;
          }}
          onTimeUpdate={(e) => setTime({ now: e.currentTarget.currentTime, len: e.currentTarget.duration || 30 })}
          aria-label="Meet VERSA: a product TVC made with AI — a woman and a man drink VERSA in a park, a car and the tea gardens, ending on the VERSA logo"
        />
        <span className="film__badge" aria-hidden="true">
          <i /> Made with AI · TVC
        </span>

        {mode === "preview" ? (
          <button type="button" className="film__play" onClick={watch}>
            <span className="film__play-ring">
              <Play size={26} aria-hidden="true" />
            </span>
            Play with sound
          </button>
        ) : (
          <div className="film__bar">
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <div
              className="film__track"
              role="slider"
              tabIndex={0}
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(time.len)}
              aria-valuenow={Math.round(time.now)}
              onClick={seek}
              onKeyDown={(e) => {
                const v = vRef.current;
                if (e.key === "ArrowRight") v.currentTime = Math.min(v.duration, v.currentTime + 5);
                if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
              }}
            >
              <span style={{ transform: `scaleX(${time.len ? time.now / time.len : 0})` }} />
            </div>
            <span className="film__time">
              {t(time.now)} / {t(time.len)}
            </span>
            <button
              type="button"
              onClick={() => {
                vRef.current.muted = !muted;
                setMuted(!muted);
              }}
              aria-label={muted ? "Sound on" : "Sound off"}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button type="button" onClick={full} aria-label="Full screen">
              <Maximize2 size={16} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
