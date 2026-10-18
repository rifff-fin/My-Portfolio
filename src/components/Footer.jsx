import React, { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import FinMark from "./FinMark";
import { scrollToSection } from "../utils/scrollHelper";

const LINKS = [
  { label: "Fin Projukti", href: "https://finprojukti.tech" },
  { label: "GitHub", href: "https://github.com/rifff-fin" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/abdullah-al-rifat-fin/" },
];

export default function Footer() {
  const [showEgg, setShowEgg] = useState(false);
  return (
    <footer className="site-footer">
      <div className="site-footer__top">
        <p className="site-footer__name">
          Abdullah Al Rifat<em>, building with Fin.</em>
        </p>
        <nav className="site-footer__links" aria-label="Elsewhere">
          {LINKS.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label} <ArrowUpRight size={13} />
            </a>
          ))}
          <a href="/Abdullah-Al-Rifat-CV.pdf" download>
            Download CV <ArrowDown size={13} />
          </a>
        </nav>
      </div>

      <div className="site-footer__bottom">
        <span className="site-footer__brand">
          <FinMark />
          <span>© {new Date().getFullYear()} Fin — Built by Al Rifat</span>
          <button className="egg-btn" onClick={() => setShowEgg(!showEgg)} aria-label="Easter egg">
            ·
          </button>
        </span>
        <button type="button" className="site-footer__top-link" onClick={() => scrollToSection("hero")}>
          Back to top <ArrowUp size={13} />
        </button>
      </div>

      {showEgg && <div className="easter">You found an easter egg 🐱 — nice!</div>}
    </footer>
  );
}
