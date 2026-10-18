import React, { useEffect, useRef, useState } from "react";
import { canWebGL } from "../utils/webgl";
import { createStarfield } from "../space/starfield";
import "../styles/ambient.css";

/**
 * Deep space behind the whole site. The 2D starfield shows at once; the three.js space
 * simulation (space/spaceScene.js: black hole, planets, asteroids, warp dust) loads after the
 * page is idle and fades in over it, then the 2D stars stop. Without WebGL the 2D starfield
 * simply stays. Nebula clouds are plain CSS gradients underneath.
 */
export function Background() {
  const starsRef = useRef(null);
  const glRef = useRef(null);
  const [glReady, setGlReady] = useState(false);

  useEffect(() => {
    let stopStars = createStarfield(starsRef.current);
    let stopScene = null;
    let disposed = false;

    if (canWebGL()) {
      const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 300));
      idle(() =>
        import("../space/spaceScene")
          .then(({ createSpaceScene }) => {
            if (disposed || !glRef.current) return;
            stopScene = createSpaceScene(glRef.current);
            setGlReady(true);
            // the 3D scene has its own stars; stop drawing the 2D ones once it has faded in
            setTimeout(() => {
              stopStars?.();
              stopStars = null;
            }, 1400);
          })
          .catch(() => {})
      );
    }

    return () => {
      disposed = true;
      stopStars?.();
      stopScene?.();
    };
  }, []);

  return (
    <div className={`space ${glReady ? "is-3d" : ""}`} aria-hidden="true">
      <div className="space__nebula space__nebula--warm" />
      <div className="space__nebula space__nebula--cool" />
      <canvas ref={starsRef} className="space__stars" />
      <canvas ref={glRef} className="space__gl" />
      <div className="space__vignette" />
    </div>
  );
}
