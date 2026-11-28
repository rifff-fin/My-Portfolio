import React, { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import MotionIcon from "./MotionIcon";
import { gsap } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { scrollToSection } from "../utils/scrollHelper";

// the motto that used to sit under the hero photo, now the journey's last words
const LINES = ["not because it’s over,", "but because every ending", "begins a new chapter."];

/**
 * The end of the journey. The dust gathers one last time into "Fin." ([data-dust="word"]),
 * the motto lights up word by word as you scroll through it, and, since every ending begins a
 * new chapter, a way back to the start.
 */
export default function Finale() {
  const ref = useRef(null);
  const reduced = useReduced();
  const [again, setAgain] = useState(false);

  useEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".finale__w",
        { opacity: 0.13 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.1,
          scrollTrigger: { trigger: ".finale__motto", start: "top 82%", end: "bottom 48%", scrub: true },
        }
      );
    }, ref);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <div className="finale" ref={ref}>
      <p className="finale__label">
        The end, for now
      </p>
      <div className="finale__stage dust-only" data-dust="word" aria-hidden="true" />
      <p className="finale__fin dust-fallback" aria-hidden="true">
        Fin.
      </p>
      <p className="finale__motto">
        <span className="sr-only">Fin — not because it’s over, but because every ending begins a new chapter.</span>
        <span aria-hidden="true">
          {LINES.map((line) => (
            <span className="finale__line" key={line}>
              {line.split(" ").map((w, j) => (
                <span className="finale__w" key={j}>
                  {w}{" "}
                </span>
              ))}
            </span>
          ))}
        </span>
      </p>
      <button
        type="button"
        className="btn ghost finale__again"
        onClick={() => scrollToSection("hero")}
        onPointerEnter={() => setAgain(true)}
        onPointerLeave={() => setAgain(false)}
      >
        <MotionIcon icon={RotateCcw} kind="spin" play={again} size={16} /> Begin again
      </button>
    </div>
  );
}
