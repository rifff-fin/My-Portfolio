import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedin } from "react-icons/fa";
import FinMark from "./FinMark";
import { Magnetic } from "./motion";
import { canWebGL } from "../utils/webgl";
import { useReduced } from "../lib/motionPref";
import "../styles/finprojukti.css";

/*
 * Fin Projukti — Rifat's studio, the second half of the About me page: the 3D logo, one line
 * on what it is, the links, and what it builds as one line of words (point at one, or tap
 * it, to read it). The pointer drives the logo's node of light from corner to corner, left
 * to right, as scrolling does on finprojukti.tech. The services follow finprojukti.tech; the
 * year comes from his CV.
 */
const SITE = "https://finprojukti.tech";
const EMAIL = "finprojukti.tech@gmail.com";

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
 * from the measured logo). It builds itself when it comes into view. Its ref takes
 * climb(p): the node of light to p (0..1) along the path, or rest(). Without WebGL the flat
 * mark stands in.
 */
const Logo3D = forwardRef(function Logo3D(props, ref) {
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
      { rootMargin: "200px" }
    );
    io.observe(boxRef.current);
    return () => {
      disposed = true;
      io.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [gl, reduced]);

  useImperativeHandle(ref, () => ({
    climb: (p) => sceneRef.current?.setProgress(p),
    rest: () => sceneRef.current?.setStep(-1),
  }));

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
});

/** The studio: the logo beside one line, the links, and what it builds. */
export default function FinProjukti() {
  const [on, setOn] = useState(0); // the service being read
  const logoRef = useRef(null);
  // the pointer across the studio, left to right, climbs the node from the foot to the ball
  const climb = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    logoRef.current?.climb((e.clientX - r.left) / r.width);
  };

  return (
    <div className="fp" id="fin-projukti" data-anchor onPointerMove={climb} onPointerLeave={() => logoRef.current?.rest()}>
      <div className="fp__logo">
        <Logo3D ref={logoRef} />
      </div>

      <div className="fp__text">
        <span className="fp-pill">
          <FinMark className="fp-pill__mark" />
          Fin Projukti
        </span>
        <p className="fp__line">
          My one-person web &amp; AI studio in Dhaka, since 2023. I find the clients, scope their ideas, then design,
          build and support them.
        </p>
        <div className="fp__links">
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
          <span className="fp-socials">
            {SOCIALS.map(({ icon: Icon, label, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Fin Projukti on ${label}`}>
                <Icon />
              </a>
            ))}
          </span>
        </div>

        {/* what the studio builds: one line of words, one note */}
        <div className="fp-build">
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
    </div>
  );
}
