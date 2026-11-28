import React, { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import Loader from "./components/Loader";
import { Background } from "./components/Ambient";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Showreel from "./components/Showreel";
import RiffGuide from "./components/RiffGuide";
import About from "./components/About";
import Timeline from "./components/Timeline";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Achievements from "./components/Achievements";
import Contact from "./components/Contact";
import Finale from "./components/Finale";
import Footer from "./components/Footer";
import Strip from "./components/Strip";
import { CHAPTERS } from "./data/chapters";
import { useReduced } from "./lib/motionPref";
import { destroySmoothScroll, initSmoothScroll, scrollToSection } from "./lib/smoothScroll";
import { dustBus } from "./space/dustBus";
import { useScrollMotion } from "./hooks/useScrollMotion";

// the game is fetched only when someone chooses to play (it is most of the site's code)
const GameMode = lazy(() => import("./components/GameMode"));

const COMPONENTS = {
  about: About,
  timeline: Timeline,
  skills: Skills,
  projects: Projects,
  achievements: Achievements,
  contact: Contact,
};
const SECTIONS = CHAPTERS.map(({ id, label }) => ({ id, label, Section: COMPONENTS[id] }));
// the film strip after the TV: these chapters ride in it, side by side (components/Strip.jsx)
const IN_STRIP = new Set(["about", "timeline", "skills"]);

export default function App() {
  const [loading, setLoading] = useState(true);
  // after the loader, the site itself; the game is an option on it (the landing and the dock)
  const [view, setView] = useState("site"); // "site" | "game"
  const reduced = useReduced();
  const onSite = !loading && view === "site";

  // no scrolling the page behind the loader
  useEffect(() => {
    document.documentElement.classList.toggle("is-loading", loading);
  }, [loading]);

  useEffect(() => {
    if (!onSite || reduced) return undefined;
    initSmoothScroll();
    return destroySmoothScroll;
  }, [onSite, reduced]);

  // the dust has nothing to draw for while the game covers the site
  useEffect(() => {
    dustBus.paused = !onSite;
  }, [onSite]);

  useScrollMotion(onSite && !reduced);

  const play = () => {
    document.querySelectorAll(".app video").forEach((v) => v.pause());
    setView("game");
  };
  const leaveGame = (sectionId) => {
    setView("site");
    if (sectionId) setTimeout(() => scrollToSection(sectionId), 80);
  };

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <AnimatePresence>{loading && <Loader key="loader" onComplete={() => setLoading(false)} />}</AnimatePresence>

      <AnimatePresence>
        {!loading && view === "game" && (
          <Suspense key="game" fallback={<div className="game-fetching" role="status" aria-label="Loading the game" />}>
            <GameMode onExit={leaveGame} />
          </Suspense>
        )}
      </AnimatePresence>

      {/* built under the loader while it plays (not after it), so it is ready when the loader fades */}
      <div className="app" aria-hidden={loading || view !== "site" ? true : undefined}>
        <Background />
        <Header onPlay={play} />
        <main>
          <section id="hero">
            <Hero ready={onSite} onPlay={play} />
          </section>
          <Strip>
            <section id="showreel" aria-label="Showreel">
              <Showreel />
            </section>
            {SECTIONS.filter((s) => IN_STRIP.has(s.id)).map(({ id, label, Section }) => (
              <section id={id} key={id} aria-label={label} data-wide={id === "timeline" ? "1" : undefined}>
                <Section />
              </section>
            ))}
          </Strip>
          {SECTIONS.filter((s) => !IN_STRIP.has(s.id)).map(({ id, label, Section }) => (
            <section id={id} key={id} aria-label={label}>
              <Section />
            </section>
          ))}
          <section id="fin" aria-label="Fin">
            <Finale />
          </section>
        </main>
        <Footer />
        <RiffGuide onPlay={play} active={onSite} />
      </div>
    </MotionConfig>
  );
}
