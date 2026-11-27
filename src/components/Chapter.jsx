import React from "react";
import { scrollToSection } from "../utils/scrollHelper";

/**
 * A section's chapter head, read like a station sign on the journey: where you are (number,
 * name) and, at the end of the line, the next stop — click it to travel on. The hairline
 * draws in as it arrives (hooks/useScrollMotion.js).
 */
export default function Chapter({ n, label, next }) {
  return (
    <div className="chapter" data-chapter>
      <div className="chapter__label">
        <span className="chapter__n">{String(n).padStart(2, "0")}</span>
        <span className="chapter__name">{label}</span>
        {next && (
          <button type="button" className="chapter__next" onClick={() => scrollToSection(next.id)}>
            <span className="chapter__next-k">Next stop</span>
            <span className="chapter__next-n">{next.n}</span>
            <span className="chapter__next-name">{next.label}</span>
            <span className="chapter__next-arrow" aria-hidden="true">
              ↓
            </span>
          </button>
        )}
      </div>
      <hr />
    </div>
  );
}
