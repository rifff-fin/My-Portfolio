import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CodeXml,
  Github,
  LayoutTemplate,
  Mail,
  Nfc,
  PenTool,
  ShoppingBag,
  Sparkles,
  Workflow,
} from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedin } from "react-icons/fa";
import FinMark from "./FinMark";
import { Magnetic, Reveal, Stagger, StaggerItem, TiltCard } from "./motion";
import { canWebGL } from "../utils/webgl";
import langlokShot from "../assets/projects/langlok.jpg";
import finShot from "../assets/projects/finprojukti.jpg";
import "../styles/finprojukti.css";

/*
 * Fin Projukti — Rifat's company. Copy follows finprojukti.tech (D:\finprojukti,
 * src/content/copy.ts) so the portfolio and the studio site say the same thing.
 */
const SITE = "https://finprojukti.tech";
const EMAIL = "finprojukti.tech@gmail.com";

const steps = [
  {
    title: "Discovery & Strategy",
    body: "Researching your manual limits. We map every friction point in your current workflow.",
  },
  {
    title: "Architecture",
    body: "Designing your digital foundation. Scalable, modular, and built to outlast trends.",
  },
  {
    title: "Engineering",
    body: "Building high-end, scalable code. Every function is intentional, every API battle-tested.",
  },
  {
    title: "Launch & Scale",
    body: "Starting your automated journey. Deployed, monitored, and ready to grow with you.",
  },
];

const services = [
  { icon: PenTool, title: "UI/UX Design", body: "Interfaces that turn visitors into customers." },
  { icon: CodeXml, title: "Web & App Development", body: "Full-stack products, from DMs to dashboards." },
  { icon: ShoppingBag, title: "E-commerce", body: "Online stores that sell, ship and restock." },
  { icon: Workflow, title: "Automation (n8n)", body: "Workflows that do the repetitive work for you." },
  { icon: LayoutTemplate, title: "Webflow", body: "Responsive sites with a CMS your team can run." },
  { icon: Sparkles, title: "Framer", body: "Interactive sites with motion that stays with people." },
];

const titleLine = {
  hidden: { y: "105%" },
  show: { y: "0%", transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
};

const socials = [
  { icon: FaInstagram, label: "Instagram", href: "https://www.instagram.com/finprojukti?igsh=MXV4MXlmYTRnaHVjNw==" },
  { icon: FaFacebook, label: "Facebook", href: "https://www.facebook.com/share/1Fxj2fg7TS/?mibextid=wwXIfr" },
  { icon: FaLinkedin, label: "LinkedIn", href: "https://www.linkedin.com/in/fin-projukti-4785163a2/" },
];

/**
 * The 3D Fin logo, as on finprojukti.tech. three.js is fetched only when the stage comes near
 * the viewport, and the render loop pauses whenever it is offscreen. Without WebGL the SVG
 * mark stands in.
 */
function Showcase({ step }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [mode, setMode] = useState(() => (canWebGL() ? "loading" : "flat"));

  useEffect(() => {
    if (mode === "flat") return undefined;
    let disposed = false;
    let engine;
    let activeIO;

    const boot = () => {
      import("../three/showcaseEngine")
        .then(({ createShowcase }) => {
          if (disposed || !canvasRef.current) return;
          engine = createShowcase(canvasRef.current);
          engineRef.current = engine;
          setMode("3d");
          activeIO = new IntersectionObserver(([en]) => engine.setActive(en.isIntersecting), {
            threshold: 0.05,
          });
          activeIO.observe(canvasRef.current);
        })
        .catch(() => !disposed && setMode("flat"));
    };

    // start loading a screen before the stage scrolls in
    const nearIO = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return;
        nearIO.disconnect();
        boot();
      },
      { rootMargin: "100% 0px" }
    );
    nearIO.observe(stageRef.current);

    const onMove = (e) => {
      const el = canvasRef.current;
      if (!el || !engineRef.current || e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      engineRef.current.pointer(
        (e.clientX - (r.left + r.width / 2)) / r.width,
        -(e.clientY - (r.top + r.height / 2)) / r.height
      );
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      disposed = true;
      nearIO.disconnect();
      activeIO?.disconnect();
      engine?.dispose();
      engineRef.current = null;
      window.removeEventListener("pointermove", onMove);
    };
    // the engine is created once; `mode` only matters for the no-WebGL case
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setStep(step);
  }, [step]);

  return (
    <div ref={stageRef} className={`fin-showcase fin-showcase--${mode}`}>
      <span className="fin-showcase__glow" aria-hidden="true" />
      <span className="fin-showcase__rings" aria-hidden="true" />
      {mode !== "flat" && <canvas ref={canvasRef} className="fin-showcase__canvas" aria-hidden="true" />}
      {mode !== "3d" && <FinMark className="fin-showcase__flat" draw />}
      {mode === "3d" && <span className="fin-showcase__hint">Drag to spin · hover the steps</span>}
    </div>
  );
}

export default function FinProjukti() {
  const [step, setStep] = useState(-1);

  return (
    <div className="fin-wrap">
      <Reveal className="fin-eyebrow">
        <span className="fin-eyebrow__pill">
          <FinMark className="fin-eyebrow__mark" />
          Founder · Fin Projukti
        </span>
        <span className="fin-eyebrow__meta">Web · Apps · Automation · AI</span>
      </Reveal>

      <div className="fin-grid">
        <Reveal className="fin-grid__visual" y={40}>
          <Showcase step={step} />
        </Reveal>

        <div className="fin-grid__copy">
          {/* the heading triggers (its lines sit clipped inside their masks until then) */}
          <motion.h2
            className="fin-title"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12 } } }}
          >
            <span className="fin-title__mask">
              <motion.span className="fin-title__line" variants={titleLine}>
                The end of manual limits.
              </motion.span>
            </span>
            <span className="fin-title__mask">
              <motion.em className="fin-title__line fin-title__em" variants={titleLine}>
                The beginning of AI growth.
              </motion.em>
            </span>
          </motion.h2>

          <Reveal as="p" className="fin-lede" delay={0.15}>
            I founded <strong>Fin Projukti</strong>, a BRAC University student-led studio in Dhaka
            building websites, apps, n8n automations and AI solutions for Bangladeshi businesses.
          </Reveal>

          <Stagger as="ol" className="fin-steps" gap={0.09} onPointerLeave={() => setStep(-1)}>
            {steps.map((s, i) => (
              <StaggerItem
                as="li"
                key={s.title}
                className={`fin-step ${step >= i ? "is-lit" : ""} ${step === i ? "is-active" : ""}`}
                onPointerEnter={() => setStep(i)}
                onFocus={() => setStep(i)}
                onBlur={() => setStep(-1)}
                tabIndex={0}
              >
                <span className="fin-step__num">0{i + 1}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <Reveal className="fin-ctas" delay={0.1}>
            <Magnetic>
              <a className="btn" href={SITE} target="_blank" rel="noopener noreferrer">
                Visit finprojukti.tech <ArrowUpRight size={16} className="btn-icon" />
              </a>
            </Magnetic>
            <Magnetic>
              <a className="btn ghost" href={`mailto:${EMAIL}`}>
                <Mail size={16} className="btn-icon" /> Start a project
              </a>
            </Magnetic>
            <div className="fin-socials">
              {socials.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Fin Projukti on ${label}`}
                >
                  <Icon />
                </a>
              ))}
            </div>
          </Reveal>
        </div>
      </div>

      {/* Services */}
      <Reveal as="h3" className="fin-subhead">
        <span>01</span> What the studio builds
      </Reveal>
      <Stagger className="fin-services" gap={0.06}>
        {services.map(({ icon: Icon, title, body }) => (
          <StaggerItem key={title} className="fin-service">
            <span className="fin-service__icon">
              <Icon size={20} />
            </span>
            <h4>{title}</h4>
            <p>{body}</p>
          </StaggerItem>
        ))}
      </Stagger>

      {/* Studio work */}
      <Reveal as="h3" className="fin-subhead">
        <span>02</span> Now at the studio
      </Reveal>
      <Stagger className="fin-work" gap={0.1}>
        <StaggerItem className="fin-work__main">
          <TiltCard
            as="a"
            href="https://langlok.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            className="fin-card fin-card--feature"
            max={3}
          >
            <div className="fin-card__media">
              <img
                src={langlokShot}
                alt="LANGLOK website, hero with an aluminium water can"
                loading="lazy"
                decoding="async"
              />
              <span className="fin-badge">
                <i /> Currently building
              </span>
            </div>
            <div className="fin-card__body">
              <span className="fin-card__kicker">Client · Langlok Int. Company Ltd., Panchagarh</span>
              <h4>LANGLOK — natural drinking water in aluminium</h4>
              <p>
                The brand website for LANGLOK: natural drinking water in aluminium cans and
                bottles, custom-branded for hotels, franchises, events and venues.
              </p>
              <div className="fin-card__tags">
                {["React", "GSAP", "Lenis", "3D"].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <span className="fin-card__link">
                langlok.netlify.app <ArrowUpRight size={15} />
              </span>
            </div>
          </TiltCard>
        </StaggerItem>

        <div className="fin-work__side">
          <StaggerItem>
            <TiltCard
              as="a"
              href={SITE}
              target="_blank"
              rel="noopener noreferrer"
              className="fin-card"
              max={4}
            >
              <div className="fin-card__media fin-card__media--short">
                <img
                  src={finShot}
                  alt="finprojukti.tech home page with the 3D Fin logo"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="fin-card__body">
                <span className="fin-card__kicker">Studio website · live</span>
                <h4>finprojukti.tech</h4>
                <p>Real-time 3D logo, a scroll-driven process, and the Fin NFC card configurator.</p>
                <span className="fin-card__link">
                  Visit site <ArrowUpRight size={15} />
                </span>
              </div>
            </TiltCard>
          </StaggerItem>

          <StaggerItem>
            <div className="fin-card fin-card--nfc">
              <div className="fin-card__body">
                <span className="fin-card__kicker">
                  <Nfc size={14} /> Our product · Fin NFC Tech
                </span>
                <h4>Fin NFC Card — Tap. Connect. Grow.</h4>
                <p>
                  A smart business card: tap it on a phone and a profile opens with contact,
                  socials and portfolio. No app to install.
                </p>
                <div className="fin-card__links">
                  <a href="https://msdiganto.netlify.app/" target="_blank" rel="noopener noreferrer">
                    Diganto’s profile <ArrowUpRight size={14} />
                  </a>
                  <a
                    href="https://github.com/rifff-fin/Abdul-Mannaf-nfc-profile"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Github size={14} /> Abdul Mannaf’s profile
                  </a>
                </div>
              </div>
            </div>
          </StaggerItem>
        </div>
      </Stagger>
    </div>
  );
}
