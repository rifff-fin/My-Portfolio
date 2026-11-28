import React, { useEffect, useRef, useState } from "react";
import "../styles/motionIcon.css";

/**
 * A Lucide icon that draws itself and moves, in the manner of the animated Lucide icon sets:
 * every stroke gets pathLength 1, so CSS can draw it in (`drawn`), and `kind` names a small
 * motion of its own (motionIcon.css) that plays while `play` is on.
 */
export default function MotionIcon({ icon: Icon, kind = "nod", drawn = true, play = false, size = 24, strokeWidth = 2, className = "" }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    ref.current.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse").forEach((s) => s.setAttribute("pathLength", "1"));
    setReady(true);
  }, []);
  const cls = ["mi", `mi--${kind}`, ready && "is-ready", drawn && "is-drawn", play && "is-play", className].filter(Boolean).join(" ");
  return (
    <span ref={ref} className={cls} aria-hidden="true">
      <Icon size={size} strokeWidth={strokeWidth} />
    </span>
  );
}
