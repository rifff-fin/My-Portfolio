import React, { useEffect, useRef, useState } from "react";
import { canWebGL } from "../utils/webgl";
import { ScrollTrigger } from "../lib/gsap";
import { afterSettle } from "../lib/later";
import "../styles/ambient.css";

/*
 * html.dust is set before the first render when WebGL is there: the page then lays out the
 * dust's stops ([data-dust] boxes, .dust-only) and hides their plain fallbacks
 * (.dust-fallback). If the engine fails, the class comes off again.
 */
const HAS_GL = canWebGL();
document.documentElement.classList.toggle("dust", HAS_GL);

/**
 * Behind the whole site: plain charcoal with a film grain (the look of sandrabamboo.com), and
 * the dust engine's canvas (space/dust.js, three.js), which draws the shapes at the journey's
 * stops. It (and three.js) loads once the visitor starts moving, or after a few seconds, and
 * fades in: its first stop is far down the page, and the first screen comes first.
 */
export function Background() {
  const glRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stopDust = null;
    let disposed = false;
    let cancel = null;
    if (HAS_GL) {
      cancel = afterSettle(
        () =>
          import("../space/dust")
            .then(({ createDust }) => createDust(glRef.current))
            .then((stop) => {
              if (disposed) return stop();
              stopDust = stop;
              setReady(true);
            })
            .catch(() => {
              document.documentElement.classList.remove("dust");
              ScrollTrigger.refresh();
            }),
        5000
      );
    }
    return () => {
      cancel?.();
      disposed = true;
      stopDust?.();
    };
  }, []);

  return (
    <div className={`space ${ready ? "is-dust" : ""}`} aria-hidden="true">
      <canvas ref={glRef} className="space__gl" />
      <div className="space__grain" />
    </div>
  );
}
