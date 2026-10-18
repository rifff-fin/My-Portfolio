import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import Loader from "./components/Loader";
import { Background } from "./components/Ambient";
import Header from "./components/Header";
import Hero from "./components/Hero";
import About from "./components/About";
import FinProjukti from "./components/FinProjukti";
import Timeline from "./components/Timeline";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Achievements from "./components/Achievements";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import ScrollDots from "./components/ScrollDots";
import Mascot from "./components/Mascot";
import Chapter from "./components/Chapter";
import { useReduced } from "./lib/motionPref";
import { destroySmoothScroll, initSmoothScroll } from "./lib/smoothScroll";
import { useScrollMotion } from "./hooks/useScrollMotion";

const SECTIONS = [
  ["about", "About", About],
  ["fin-projukti", "Fin Projukti", FinProjukti],
  ["timeline", "Journey", Timeline],
  ["skills", "Skills", Skills],
  ["projects", "Projects", Projects],
  ["achievements", "Achievements", Achievements],
  ["contact", "Contact", Contact],
];

export default function App() {
  const [loading, setLoading] = useState(true);
  const reduced = useReduced();

  useEffect(() => {
    if (loading || reduced) return undefined;
    initSmoothScroll();
    return destroySmoothScroll;
  }, [loading, reduced]);

  useScrollMotion(!loading && !reduced);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <AnimatePresence mode="wait">
        {loading && <Loader key="loader" onComplete={() => setLoading(false)} />}
      </AnimatePresence>

      {!loading && (
        <div className="app">
          <Background />
          <Header />
          <main>
            <section id="hero"><Hero /></section>
            {SECTIONS.map(([id, label, Section], i) => (
              <section id={id} key={id}>
                <Chapter n={i + 1} label={label} />
                <Section />
              </section>
            ))}
          </main>
          <Footer />
          <ScrollDots />
          <Mascot />
        </div>
      )}
    </MotionConfig>
  );
}
