import React from "react";
import ReactDOM from "react-dom/client";
import "./lib/motionPref"; // sets html[data-reduced] before the first paint
import App from "./App";
import "./styles/vars.css";
import "./styles/global.css";
import "./styles/type.css"; // the type scale, last so it wins
import "./styles/layout.css"; // shared content width and spacing
import "./styles/premium.css"; // the finprojukti.tech design language
import "./styles/classy.css"; // hairline grids, editorial headers, contact and footer
import "./styles/journey.css"; // the journey: titles, dust stops, ruler, finale — last

// the web fonts (preloaded in index.html) go on without holding the first paint; until they
// arrive the text shows in the system font (display=swap)
const fonts = document.querySelector('link[rel="preload"][as="style"]');
if (fonts) {
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = fonts.href;
  document.head.appendChild(sheet);
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
