import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedin } from "react-icons/fa";
import FinMark from "./FinMark";
import { Magnetic } from "./motion";
import { canWebGL } from "../utils/webgl";
import { useReduced } from "../lib/motionPref";
import "../styles/finprojukti.css";

/*
 * Fin Projukti — Rifat's studio, on one screen: the 3D logo, its two lines, the links, and
 * what the studio builds as one line of words (point at one, or tap it, to read it). The
 * services follow finprojukti.tech; the numbers come from his CV.
 */
const SITE = "https://finprojukti.tech";
const EMAIL = "finprojukti.tech@gmail.com";

// [value, label, corner of the logo's square]
const STATS = [
  ["2023", "running since", "s0"],
  ["Dhaka", "a one-person studio", "s3"],
];

const SERVICES = [
  { title: "UI/UX Design", body: "Interfaces that turn visitors into customers." },
  { title: "Web & Apps", body: "Full-stack products, from DMs to dashboards." },
  { title: "E-commerce", body: "Stores with bKash, Nagad and COD checkout, the Pathao courier API and automated inventory." },
  { title: "Automation", body: "n8n and WhatsApp workflows that do the repetitive work for you." },
  { title: "Webflow", body: "Responsive sites with a CMS your team can run." },
  { title: "Framer", body: "Interactive sites with motion that stays with people." },
  { title: "Fin NFC Card", body: "The studio’s own smart business card: tap it on a phone and a profile opens. No app." },
];

const SOCIALS = [
  { icon: FaInstagram, label: "Instagram", href: "https://www.instagram.com/finprojukti?igsh=MXV4MXlmYTRnaHVjNw==" },
  { icon: FaFacebook, label: "Facebook", href: "https://www.facebook.com/share/1Fxj2fg7TS/?mibextid=wwXIfr" },
  { icon: FaLinkedin, label: "LinkedIn", href: "https://www.linkedin.com/in/fin-projukti-4785163a2/" },
];

/**
 * The Fin logo in 3D, the one on finprojukti.tech (fin/finLogoScene.js: amber glass, built
 * from the measured logo). It builds itself when it comes into view; `step` sends its node of
 * light up to that step's corner. Without WebGL the flat mark stands in.
 */
function Logo3D({ step }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const reduced = useReduced();
  const [gl] = useState(canWebGL);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!gl) return undefined;
    let disposed = false;
    let started = false;
    const io = new IntersectionObserver(
      ([e]) => {
        sceneRef.current?.setActive(e.isIntersecting);
        if (e.isIntersecting && !started) {
          started = true;
          import("../fin/finLogoScene")
            .then(({ createFinLogoScene }) => {
              if (disposed) return;
              sceneRef.current = createFinLogoScene(canvasRef.current, { reduced });
              setReady(true);
            })
            .catch(() => {});
        }
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(boxRef.current);
    return () => {
      disposed = true;
      io.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [gl, reduced]);

  useEffect(() => {
    sceneRef.current?.setStep(step);
  }, [step, ready]);

  return (
    <div className="fp-logo" ref={boxRef}>
      <span className="fp-logo__glow" aria-hidden="true" />
      {gl ? (
        <canvas ref={canvasRef} className={`fp-logo__gl ${ready ? "is-ready" : ""}`} aria-label="The Fin Projukti logo in 3D" />
      ) : (
        <FinMark className="fp-logo__flat" draw />
      )}
    </div>
  );
}

export default function FinProjukti() {
  const [on, setOn] = useState(0); // the service being read
  const [lit, setLit] = useState(false); // pointing at the services lights the logo

  return (
    <div className="fp-stage">
      <span className="fp-stage__word" aria-hidden="true">
        Fin Projukti
      </span>

      <div className="fp-stage__top">
        <span className="fp-pill">
          <FinMark className="fp-pill__mark" />
          Founder · Fin Projukti
        </span>
        <span className="fp-stage__meta">Web · Apps · Automation · AI</span>
      </div>

      <div className="fp-stage__mid">
        <div className="fp-side fp-side--left">
          <h2 className="fp-title" id="fp-title">
            The end of manual limits<span className="fp-dot">.</span>
          </h2>
          <p className="fp-lede">
            I founded and run <strong>Fin Projukti</strong>, a one-person web &amp; AI studio in Dhaka. I find the clients,
            scope and price their ideas, then design, build, deploy and support them.
          </p>
        </div>

        <div className="fp-stage__logo">
          <Logo3D step={lit ? 3 : -1} />
          <ul className="fp-stats">
            {STATS.map(([v, l, corner]) => (
              <li key={l} className={`fp-stat ${corner}`}>
                <b>{v}</b>
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fp-side fp-side--right">
          <p className="fp-title fp-title--em">The beginning of AI growth.</p>
          <div className="fp-ctas">
            <Magnetic>
              <a className="btn" href={SITE} target="_blank" rel="noopener noreferrer">
                finprojukti.tech <ArrowUpRight size={16} />
              </a>
            </Magnetic>
            <Magnetic>
              <a className="btn ghost" href={`mailto:${EMAIL}`}>
                <Mail size={16} /> Start a project
              </a>
            </Magnetic>
          </div>
          <div className="fp-socials">
            {SOCIALS.map(({ icon: Icon, label, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Fin Projukti on ${label}`}>
                <Icon />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- what the studio builds: one line of words, one note ---------- */}
      <div className="fp-build" onPointerEnter={() => setLit(true)} onPointerLeave={() => setLit(false)}>
        <h3 className="fp-build__k">What the studio builds</h3>
        <ul className="fp-build__list">
          {SERVICES.map((sv, i) => (
            <li key={sv.title}>
              <button
                type="button"
                className={`fp-build__word ${on === i ? "is-on" : ""}`}
                aria-pressed={on === i}
                aria-describedby="fp-build-note"
                onPointerEnter={() => setOn(i)}
                onFocus={() => setOn(i)}
                onClick={() => setOn(i)}
              >
                {sv.title}
              </button>
            </li>
          ))}
        </ul>
        <p className="fp-build__note" id="fp-build-note" aria-live="polite">
          <span key={on}>
            <b>0{on + 1}</b> {SERVICES[on].body}
          </span>
        </p>
      </div>
    </div>
  );
}
