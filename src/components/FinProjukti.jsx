import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CodeXml, LayoutTemplate, Mail, Nfc, PenTool, ShoppingBag, Sparkles, Workflow } from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedin } from "react-icons/fa";
import FinMark from "./FinMark";
import { Magnetic, Reveal, Stagger, StaggerItem } from "./motion";
import { canWebGL } from "../utils/webgl";
import { useReduced } from "../lib/motionPref";
import { gsap, ScrollTrigger } from "../lib/gsap";
import "../styles/finprojukti.css";

/*
 * Fin Projukti — Rifat's studio. The process and services follow finprojukti.tech
 * (D:\finprojukti, src/content/copy.ts); the numbers and the work come from his CV.
 */
const SITE = "https://finprojukti.tech";
const EMAIL = "finprojukti.tech@gmail.com";

const STEPS = [
  { title: "Discovery & Strategy", body: "Researching your manual limits. We map every friction point in your current workflow." },
  { title: "Architecture", body: "Designing your digital foundation. Scalable, modular, and built to outlast trends." },
  { title: "Engineering", body: "Building high-end, scalable code. Every function is intentional, every API battle-tested." },
  { title: "Launch & Scale", body: "Starting your automated journey. Deployed, monitored, and ready to grow with you." },
];

// [value, label, corner of the logo's square]
const STATS = [
  ["2023", "running since", "s0"],
  ["Dhaka", "a one-person studio", "s3"],
];

const SERVICES = [
  { icon: PenTool, title: "UI/UX Design", body: "Interfaces that turn visitors into customers." },
  { icon: CodeXml, title: "Web & App Development", body: "Full-stack products, from DMs to dashboards." },
  { icon: ShoppingBag, title: "E-commerce", body: "Stores with bKash, Nagad and COD checkout, the Pathao courier API and automated inventory." },
  { icon: Workflow, title: "Automation", body: "n8n and WhatsApp workflows that do the repetitive work for you." },
  { icon: LayoutTemplate, title: "Webflow", body: "Responsive sites with a CMS your team can run." },
  { icon: Sparkles, title: "Framer", body: "Interactive sites with motion that stays with people." },
  { icon: Nfc, title: "Fin NFC Card", body: "The studio’s own smart business card: tap it on a phone and a profile opens. No app." },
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
  const reduced = useReduced();
  const stageRef = useRef(null);
  const [step, setStep] = useState(-1);
  const [pinned, setPinned] = useState(false);

  // wide screens, motion on: the stage holds while you scroll, and the four steps play in turn
  useEffect(() => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const stage = stageRef.current;
      stage.classList.add("is-pinned");
      setPinned(true);
      const apply = (p) => {
        stage.style.setProperty("--p", p.toFixed(4));
        const s = p < 0.06 ? -1 : Math.min(3, Math.floor(((p - 0.06) / 0.9) * 4));
        setStep(s);
        stage.style.setProperty("--sp", Math.max(0, Math.min(1, (((p - 0.06) / 0.9) * 4) % 1)).toFixed(3));
      };
      requestAnimationFrame(() => apply(0));
      ScrollTrigger.create({
        trigger: stage,
        start: "top top",
        end: () => `+=${window.innerHeight * 2.4}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => apply(self.progress),
        onRefresh: (self) => apply(self.progress),
      });
      return () => {
        stage.classList.remove("is-pinned");
        stage.style.removeProperty("--p");
        stage.style.removeProperty("--sp");
        setPinned(false);
        setStep(-1);
      };
    });
    return () => mm.revert();
  }, [reduced]);

  // without the pin, a step lights up when you point at it (or focus it)
  const point = (i) => () => !pinned && setStep(i);

  return (
    <div className="fp">
      {/* ---------- the stage ---------- */}
      <section className="fp-stage" ref={stageRef} aria-labelledby="fp-title">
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
            <Logo3D step={step} />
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

        <ol className="fp-steps" onPointerLeave={() => !pinned && setStep(-1)}>
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={`fp-step ${step === i ? "is-active" : ""} ${step > i ? "is-done" : ""}`}
              onPointerEnter={point(i)}
              onFocus={point(i)}
              tabIndex={pinned ? -1 : 0}
            >
              <span className="fp-step__bar" aria-hidden="true">
                <i />
              </span>
              <span className="fp-step__n">
                0{i + 1} <em>/ 04</em>
              </span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- what the studio builds ---------- */}
      <Reveal as="h3" className="fp-head">
        What the studio builds
      </Reveal>
      <Stagger as="ul" className="fp-services" gap={0.06}>
        {SERVICES.map(({ icon: Icon, title, body }, i) => (
          <StaggerItem as="li" key={title} className="fp-service" tabIndex={0}>
            <span className="fp-service__n">0{i + 1}</span>
            <h4>{title}</h4>
            <p>{body}</p>
            <span className="fp-service__icon" aria-hidden="true">
              <Icon size={22} />
            </span>
          </StaggerItem>
        ))}
      </Stagger>

    </div>
  );
}
