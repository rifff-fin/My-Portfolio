import React from "react";
import {
  LOGO_CIRCLE,
  LOGO_COLOR,
  LOGO_FOOT,
  LOGO_STROKE,
  LOGO_STROKE_D,
  LOGO_VIEWBOX,
} from "../brand/finLogo";
import "../styles/finmark.css";

/**
 * The Fin logo mark as SVG, drawn from the measured geometry.
 *  - draw: the stroke draws itself from the foot to the node (loader, hover)
 *  - tone: "brand" (orange) or "current" (inherits text colour)
 */
export default function FinMark({ className = "", title, draw = false, tone = "brand" }) {
  const color = tone === "brand" ? LOGO_COLOR : "currentColor";
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      className={`fin-mark ${draw ? "fin-mark--draw" : ""} ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path
        className="fin-mark__path"
        d={LOGO_STROKE_D}
        pathLength="1"
        fill="none"
        stroke={color}
        strokeWidth={LOGO_STROKE}
        strokeLinejoin="round"
      />
      <circle
        className="fin-mark__ball"
        cx={LOGO_CIRCLE.cx}
        cy={LOGO_CIRCLE.cy}
        r={LOGO_CIRCLE.r}
        fill={color}
      />
      <rect
        className="fin-mark__foot"
        x={LOGO_FOOT.x}
        y={LOGO_FOOT.y}
        width={LOGO_FOOT.w}
        height={LOGO_FOOT.h}
        rx={LOGO_FOOT.r}
        fill={color}
      />
    </svg>
  );
}
