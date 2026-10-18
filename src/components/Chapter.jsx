import React from "react";

/** A section's chapter head, as on finprojukti.tech: number, name, a hairline that draws in. */
export default function Chapter({ n, label }) {
  return (
    <div className="chapter" data-chapter>
      <div className="chapter__label">
        <span className="chapter__n">{String(n).padStart(2, "0")}</span>
        <span className="chapter__name">{label}</span>
        <span className="chapter__star" aria-hidden="true">✦</span>
      </div>
      <hr />
    </div>
  );
}
