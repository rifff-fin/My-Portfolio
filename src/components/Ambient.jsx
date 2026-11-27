import React, { useEffect, useRef, useState } from "react";
import { canWebGL } from "../utils/webgl";
import { ScrollTrigger } from "../lib/gsap";
import "../styles/ambient.css";

/*
 * html.dust is set before the first render when WebGL is there: the page then lays out the
 * dust's stops ([data-dust] boxes, .dust-only) and hides their plain fallbacks
 * (.dust-fallback). If the engine fails, the class comes off again.
 */
const HAS_GL = canWebGL();
document.documentElement.classList.toggle("dust", HAS_GL);
// start fetching the engine (and three.js) now, while the loader runs
const dustModule = HAS_GL ? import("../space/dust") : null;
dustModule?.catch(() => {}); // a failure is handled where the engine starts

/**
 * Behind the whole site: plain charcoal with a film grain (the look of sandrabamboo.com), and
 * the dust engine's canvas (space/dust.js, three.js), which draws the shapes at the journey's
 * stops. It loads once the page is idle and fades in.
 */
export function Background() {
  const glRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stopDust = null;
    let disposed = false;
    if (HAS_GL) {
      const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
      idle(
        () =>
          dustModule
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
        { timeout: 600 }
      );
    }
    return () => {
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
