import React, { useEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";

// the motto that used to sit under the hero photo, now the journey's last words
const LINES = ["not because it’s over,", "but because every ending", "begins a new chapter."];

/**
 * The end of the journey. The dust gathers one last time into "Fin." ([data-dust="word"]),
 * and the motto lights up word by word as you scroll through it.
 */
export default function Finale() {
  const ref = useRef(null);
  const reduced = useReduced();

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
    </div>
  );
}
