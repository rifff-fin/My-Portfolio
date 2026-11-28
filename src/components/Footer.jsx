import React, { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import MotionIcon from "./MotionIcon";
import FinMark from "./FinMark";
import { CHAPTERS } from "../data/chapters";
import { useDhakaTime } from "../lib/useDhakaTime";
import { useFitWidth } from "../hooks/useFitWidth";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/footer.css";

const ELSEWHERE = [
  { label: "Fin Projukti", href: "https://finprojukti.tech" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/abdullah-al-rifat-fin/" },
  { label: "GitHub", href: "https://github.com/rifff-fin" },
  { label: "Facebook", href: "https://www.facebook.com/riff.fin.fin" },
  { label: "Instagram", href: "https://www.instagram.com/coca_cola_0_0_0_0/" },
];

/** A link whose arrow moves when you point at it. */
function Out({ href, children, download, icon = ArrowUpRight, kind = "arrow" }) {
  const [on, setOn] = useState(false);
  return (
    <a
      href={href}
      {...(download ? { download: true } : { target: "_blank", rel: "noopener noreferrer" })}
      onPointerEnter={() => setOn(true)}
      onPointerLeave={() => setOn(false)}
    >
      {children} <MotionIcon icon={icon} kind={kind} play={on} size={14} />
    </a>
  );
}

/**
 * The foot of the page: the journey's chapters, the other places to find me, the ways to
 * write; then my name across the whole width in the landing's wide capitals, and a last line
 * with the time in Dhaka and the way back up.
 */
export default function Footer() {
  const nameRef = useRef(null);
  const time = useDhakaTime();
  const [egg, setEgg] = useState(false);
  const [up, setUp] = useState(false);
  useFitWidth(nameRef);

  const jump = (id) => (e) => {
    e.preventDefault();
    scrollToSection(id);
  };

  return (
    <footer className="site-footer ft">
      <div className="ft__cols">
        <nav className="ft__col" aria-label="The journey">
          <h2>The journey</h2>
          <ul>
            <li>
              <a href="#hero" onClick={jump("hero")}>
                Start
              </a>
            </li>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`} onClick={jump(c.id)}>
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="ft__col" aria-label="Elsewhere">
          <h2>Elsewhere</h2>
          <ul>
            {ELSEWHERE.map((l) => (
              <li key={l.label}>
                <Out href={l.href}>{l.label}</Out>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ft__col">
          <h2>Say hello</h2>
          <ul>
            <li>
              <a href="mailto:rifat.lions.002@gmail.com">rifat.lions.002@gmail.com</a>
            </li>
            <li>
              <a href="tel:+8801701004480">+880 1701-004480</a>
            </li>
            <li>
              <Out href="/Abdullah-Al-Rifat-CV.pdf" download icon={ArrowDown} kind="nod">
                Download CV
              </Out>
            </li>
          </ul>
          <p className="ft__free">
            <i aria-hidden="true" /> Available full-time from January 2027
          </p>
        </div>
      </div>

      <div className="ft__mark">
        <p className="ft__name" ref={nameRef} aria-hidden="true">
          <span className="ft__nl">Abdullah </span>
          <span className="ft__nl">
            Al Rifat<span className="sq" />
          </span>
        </p>
      </div>

      <div className="ft__bar">
        <span className="ft__brand">
          <FinMark />
          <span>© {new Date().getFullYear()} Abdullah Al Rifat</span>
          <button type="button" className="egg-btn" onClick={() => setEgg((v) => !v)} aria-label="Easter egg">
            ·
          </button>
        </span>
        <span className="ft__time">
          Dhaka <b>{time}</b> GMT+6
        </span>
        <button
          type="button"
          className="ft__up"
          onClick={() => scrollToSection("hero")}
          onPointerEnter={() => setUp(true)}
          onPointerLeave={() => setUp(false)}
        >
          Back to the start <MotionIcon icon={ArrowUp} kind="hop" play={up} size={14} />
        </button>
      </div>

      {egg && <p className="ft__egg">You found an easter egg 🐱 — nice!</p>}
    </footer>
  );
}
