import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import Loader from "./components/Loader";
import { Background } from "./components/Ambient";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Showreel from "./components/Showreel";
import Gate from "./components/Gate";
import GameMode from "./components/GameMode";
import RiffGuide from "./components/RiffGuide";
import About from "./components/About";
import Timeline from "./components/Timeline";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Achievements from "./components/Achievements";
import Contact from "./components/Contact";
import Finale from "./components/Finale";
import Footer from "./components/Footer";
import JourneyHUD from "./components/JourneyHUD";
import Chapter from "./components/Chapter";
import Strip from "./components/Strip";
import { CHAPTERS, chapterNo } from "./data/chapters";
import { useReduced } from "./lib/motionPref";
import { destroySmoothScroll, initSmoothScroll, scrollToSection } from "./lib/smoothScroll";
import { dustBus } from "./space/dustBus";
import { useScrollMotion } from "./hooks/useScrollMotion";

const COMPONENTS = {
  about: About,
  timeline: Timeline,
  skills: Skills,
  projects: Projects,
  achievements: Achievements,
  contact: Contact,
};
const SECTIONS = CHAPTERS.map(({ id, label }, i) => ({ id, label, n: i + 1, Section: COMPONENTS[id] }));
// the film strip after the TV: these chapters ride in it, side by side (components/Strip.jsx)
const IN_STRIP = new Set(["about", "timeline", "skills"]);

// the journey's stops, for the ruler: the start, every chapter, and the end
const STOPS = [
  { id: "hero", n: "00", label: "Start" },
  ...CHAPTERS.map(({ id, label }, i) => ({ id, n: chapterNo(i), label })),
  { id: "fin", n: chapterNo(CHAPTERS.length), label: "Fin." },
];

/*
 * Every visit opens on the gate ("Welcome to Riff": the game or the regular view), unless the
 * visitor came with a link to a section.
 */
const firstView = () => (window.location.hash ? "site" : "gate");

export default function App() {
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(firstView); // "gate" | "site" | "game"
  const reduced = useReduced();
  const onSite = !loading && view === "site";

  useEffect(() => {
    if (!onSite || reduced) return undefined;
    initSmoothScroll();
    return destroySmoothScroll;
  }, [onSite, reduced]);

  // the dust has nothing to draw for while the gate or the game covers the site
  useEffect(() => {
    dustBus.paused = !onSite;
  }, [onSite]);

  useScrollMotion(onSite && !reduced);

  const choose = (choice, sectionId) => {
    setView(choice);
    if (sectionId) setTimeout(() => scrollToSection(sectionId), 120);
  };
  const play = () => setView("game");
  const leaveGame = (sectionId) => {
    setView("site");
    if (sectionId) setTimeout(() => scrollToSection(sectionId), 80);
  };

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <AnimatePresence>
        {loading && <Loader key="loader" onComplete={() => setLoading(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {!loading && view === "gate" && <Gate key="gate" onChoose={choose} />}
        {!loading && view === "game" && <GameMode key="game" onExit={leaveGame} />}
      </AnimatePresence>

      {!loading && (
        <div className="app" aria-hidden={view !== "site" ? true : undefined}>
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
              {SECTIONS.filter((s) => IN_STRIP.has(s.id)).map(({ id, label, n, Section }) => (
                <section id={id} key={id} data-wide={id === "timeline" ? "1" : undefined}>
                  <Chapter n={n} label={label} next={STOPS[n + 1]} />
                  <Section />
                </section>
              ))}
            </Strip>
            {SECTIONS.filter((s) => !IN_STRIP.has(s.id)).map(({ id, label, n, Section }) => (
              <section id={id} key={id}>
                <Chapter n={n} label={label} next={STOPS[n + 1]} />
                <Section />
              </section>
            ))}
            <section id="fin" aria-label="Fin">
              <Finale />
            </section>
          </main>
          <Footer />
          <JourneyHUD stops={STOPS} />
          <RiffGuide onPlay={play} active={onSite} />
        </div>
      )}
    </MotionConfig>
  );
}
