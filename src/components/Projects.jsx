import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useInView } from "framer-motion";
import { ArrowUpRight, ChevronDown, Github } from "lucide-react";
import { SplitText, Stagger, StaggerItem } from "./motion";
import Clip from "./Clip";
import SpreniaCase from "./SpreniaCase";
import AdFilm from "./AdFilm";
import GitHubRepos from "./GitHubRepos";
import { FILTERS, PROJECTS, matchesFilter } from "../data/projects";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { scrollToY, scrollVelocity } from "../lib/smoothScroll";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/projects.css";

// the live sites on the wall, newest first (Sprénia has its own case above it)
const SELECTED = ["fin-projukti", "stepupbd", "moons-wardrobe", "artographica", "ekotro", "kaajkaam", "bdquake"];
const TOOLS = ["React", "Three.js", "GSAP", "Node.js", "MongoDB", "Socket.IO", "Zustand", "Leaflet"];
const INITIAL = 10; // index rows shown before "Show all"
const pad = (n) => String(n).padStart(2, "0");

function Links({ p }) {
  return (
    <>
      {p.liveUrl && (
        <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">
          Live <ArrowUpRight size={13} />
        </a>
      )}
      {p.githubUrl && (
        <a href={p.githubUrl} target="_blank" rel="noopener noreferrer">
          <Github size={13} /> Code
        </a>
      )}
    </>
  );
}

/**
 * Two bands of big type running in opposite directions: the projects on the wall below one
 * way, the tools they are built with the other. Scrolling pushes them along, and the
 * direction you scroll is the direction they run.
 */
function Marquee({ names }) {
  const reduced = useReduced();
  const rootRef = useRef(null);
  const rows = [
    { items: names, cls: "" },
    { items: TOOLS, cls: "marquee__row--outline" },
  ];

  useEffect(() => {
    if (reduced) return undefined;
    const root = rootRef.current;
    const lanes = [...root.querySelectorAll(".marquee__track")].map((el, i) => ({
      el,
      dir: i % 2 ? 1 : -1,
      x: 0,
      w: 1,
    }));
    const measure = () =>
      lanes.forEach((l) => {
        l.w = l.el.scrollWidth / 2 || 1;
      });
    measure();

    let on = false;
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting), { rootMargin: "80px 0px" });
    io.observe(root);

    let heading = 1;
    const tick = (_time, dt) => {
      if (!on) return;
      const v = scrollVelocity();
      if (Math.abs(v) > 0.2) heading = Math.sign(v);
      const step = (0.55 + Math.min(Math.abs(v), 50) * 0.28) * (dt / 16.67) * heading;
      lanes.forEach((l) => {
        l.x = (((l.x + l.dir * step) % l.w) - l.w) % l.w; // always in (-w, 0]
        l.el.style.transform = `translate3d(${l.x}px, 0, 0)`;
      });
    };
    gsap.ticker.add(tick);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      window.removeEventListener("resize", measure);
      lanes.forEach((l) => (l.el.style.transform = ""));
    };
  }, [reduced]);

  return (
    <div className="marquee" ref={rootRef} aria-hidden="true">
      {rows.map(({ items, cls }) => (
        <div className={`marquee__row ${cls}`} key={items[0]}>
          <div className="marquee__track">
            {[...items, ...items].map((t, i) => (
              <span className="marquee__item" key={i}>
                {t}
                <i />
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Selected work on a curved wall. On wide screens with motion on, the section pins and
 * scrolling turns the wall: the cards sit on the inside of a cylinder, so the ones at the
 * edges bend toward you, with a little colour fringing. The card in the crosshairs plays its
 * screen recording; clicking another travels to it. Otherwise it is a row you swipe, and the
 * card in view plays.
 */
function CurvedWall({ items }) {
  const reduced = useReduced();
  const wallRef = useRef(null);
  const stageRef = useRef(null);
  const cardsRef = useRef([]);
  const stRef = useRef(null);
  const inView = useInView(wallRef, { margin: "60px 0px" });
  const [curved, setCurved] = useState(false);
  const [view, setView] = useState({ i: 0, dir: 1 }); // the card in front, and which way we came
  const [swiped, setSwiped] = useState(0); // the card in view in the flat row
  const n = items.length;

  useEffect(() => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      // switch the layout before the pin measures it (React catches up on the next render)
      const wall = wallRef.current;
      wall.classList.add("is-curved");
      setCurved(true);
      const cards = cardsRef.current;
      const place = (a) => {
        const cw = cards[0]?.offsetWidth || 520;
        const step = cw + 56;
        const R = Math.max(1000, cw * 2.1);
        // a card turned far enough comes toward the viewer by R(1 - cos θ); past the
        // perspective distance (1000px on .wall__stage) it would be behind the eye and project
        // to an enormous box, so cards stop turning (and are hidden) before that
        const dMax = Math.acos(Math.max(-1, 1 - 800 / R)) / (step / R);
        cards.forEach((el, i) => {
          if (!el) return;
          const d = i - a;
          const far = Math.abs(d);
          const dd = Math.max(-dMax, Math.min(dMax, d));
          const fade = Math.min(1, Math.max(0, (dMax - far) / 0.6));
          el.style.transform = `translateZ(${R}px) rotateY(${(-dd * step) / R}rad) translateZ(${-R}px)`;
          el.style.opacity = String(fade * (1 - Math.max(0, far - 0.5) * 0.28));
          el.style.visibility = fade === 0 ? "hidden" : ""; // round the back: not clickable or tabbable
          el.style.setProperty("--ab", `${Math.min(6, far * 3).toFixed(1)}px`);
        });
      };
      const show = (a) => {
        const next = Math.round(a);
        setView((v) => (v.i === next ? v : { i: next, dir: next > v.i ? 1 : -1 }));
      };
      // the cards are laid out by now; the wall only needs its first frame
      requestAnimationFrame(() => place(0));
      stRef.current = ScrollTrigger.create({
        trigger: wallRef.current,
        start: "top top",
        end: () => `+=${(n - 1) * window.innerHeight * 0.55}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const a = self.progress * (n - 1);
          place(a);
          show(a);
        },
        onRefresh: (self) => place(self.progress * (n - 1)),
      });
      return () => {
        stRef.current = null;
        cards.forEach((el) => {
          if (!el) return;
          el.style.transform = "";
          el.style.opacity = "";
          el.style.visibility = "";
        });
        wall.classList.remove("is-curved");
        setCurved(false);
      };
    });
    return () => mm.revert();
  }, [reduced, n]);

  const travelTo = (i) => {
    const st = stRef.current;
    if (st) scrollToY(st.start + (i / (n - 1)) * (st.end - st.start));
  };

  // flat row: the card nearest the left edge of the strip is the one in view
  const onSwipe = () => {
    if (curved) return;
    const stage = stageRef.current;
    const card = cardsRef.current[0];
    if (!stage || !card) return;
    setSwiped(Math.min(n - 1, Math.round(stage.scrollLeft / (card.offsetWidth + 16))));
  };

  const playing = curved ? view.i : swiped;
  const p = items[view.i];

  return (
    <div className={`wall ${curved ? "is-curved" : ""}`} ref={wallRef}>
      <div className="wall__stage" ref={stageRef} onScroll={onSwipe}>
        {items.map((item, i) => (
          <a
            key={item.id}
            ref={(el) => (cardsRef.current[i] = el)}
            className={`wall-card ${curved && i === view.i ? "is-active" : ""}`}
            href={item.liveUrl ?? item.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (curved && i !== view.i) {
                e.preventDefault();
                travelTo(i);
              }
            }}
          >
            <span className="wall-card__media">
              {item.video ? (
                <Clip
                  src={item.video}
                  poster={item.image}
                  label={`${item.title} website, screen recording`}
                  play={!reduced && inView && i === playing}
                />
              ) : (
                <img src={item.image} alt={`${item.title} website`} loading="lazy" decoding="async" />
              )}
              {item.status === "building" && (
                <span className="wall-card__badge">
                  <i /> Building now
                </span>
              )}
            </span>
            <span className="wall-card__cap">
              <span className="wall-card__kicker">
                {item.kicker} · {item.year}
              </span>
              <span className="wall-card__title">{item.title}</span>
            </span>
          </a>
        ))}
        <div className="wall__frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>

      {/* always in the layout, so the pinned height never changes; shown only on the wall.
          Each new caption slides in from the side the wall turned from. */}
      <div className="wall__caption" aria-hidden={!curved}>
        <span className="wall__count">
          {pad(view.i + 1)} / {pad(n)}
        </span>
        <motion.div
          key={view.i}
          className="wall__caption-body"
          initial={{ opacity: 0, x: view.dir * 56 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="wall__kicker">
            {p.kicker} · {p.year}
          </span>
          <h3 className="wall__title">{p.title}</h3>
          <p className="wall__desc">{p.description}</p>
          <div className="wall__links">
            <Links p={p} />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * A small screen that follows the pointer over the index and shows the hovered project
 * (its recording, or its screenshot), leaning into the direction you move. Mouse only.
 */
function IndexPreview({ project, on }) {
  const ref = useRef(null);
  const onRef = useRef(on);

  useEffect(() => {
    onRef.current = on;
  }, [on]);

  useEffect(() => {
    const el = ref.current;
    const xTo = gsap.quickTo(el, "x", { duration: 0.55, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.55, ease: "power3" });
    const rTo = gsap.quickTo(el, "rotation", { duration: 0.7, ease: "power3" });
    let lastX = null;
    let settle = 0;
    const onMove = (e) => {
      const w = el.offsetWidth;
      const left = e.clientX + w + 40 > window.innerWidth; // flip to the left near the edge
      const x = left ? e.clientX - w - 28 : e.clientX + 28;
      const y = e.clientY - el.offsetHeight / 2;
      if (!onRef.current) {
        // hidden: wait at the pointer, so it appears there instead of flying in
        gsap.set(el, { x, y, rotation: 0 });
        lastX = null;
        return;
      }
      xTo(x);
      yTo(y);
      if (lastX !== null) rTo(Math.max(-9, Math.min(9, (e.clientX - lastX) * 0.45)));
      lastX = e.clientX;
      clearTimeout(settle);
      settle = setTimeout(() => rTo(0), 90);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      clearTimeout(settle);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return createPortal(
    <div className={`pindex-preview ${on ? "is-on" : ""}`} ref={ref} aria-hidden="true">
      {project &&
        (project.video ? (
          <Clip key={project.id} src={project.video} poster={project.image} play={on} />
        ) : (
          <img key={project.id} src={project.image} alt="" decoding="async" />
        ))}
    </div>,
    document.body
  );
}

/** Every project as an index: number, name, what it is, what it is built with, year, links. */
function ProjectIndex() {
  const reduced = useReduced();
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [previewOn, setPreviewOn] = useState(false);
  const mouse = useMemo(() => window.matchMedia("(hover: hover) and (pointer: fine)").matches, []);
  const preview = mouse && !reduced;

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, PROJECTS.filter((p) => matchesFilter(p, f.id)).length])),
    []
  );
  const list = useMemo(() => PROJECTS.filter((p) => matchesFilter(p, filter)), [filter]);
  const shown = expanded ? list : list.slice(0, INITIAL);

  const toggle = () => {
    if (expanded) scrollToSection("project-index");
    setExpanded((v) => !v);
  };

  const enter = (p) => {
    if (!preview) return;
    const has = Boolean(p.image || p.video);
    if (has) setHovered(p);
    setPreviewOn(has);
  };

  return (
    <div className="pindex" id="project-index">
      <div className="pindex__head">
        <h3 className="pindex__title">
          The <em>index</em>
        </h3>
        <div className="projects-filters" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-chip ${filter === f.id ? "is-active" : ""}`}
              aria-pressed={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                setExpanded(false);
              }}
            >
              {f.label}
              <span className="filter-chip__count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <Stagger
        as="ol"
        key={filter}
        className="pindex__list"
        gap={0.03}
        onPointerLeave={() => setPreviewOn(false)}
      >
        {shown.map((p, i) => (
          <StaggerItem as="li" key={p.id} className="pindex-row" onPointerEnter={() => enter(p)}>
            <span className="pindex-row__n">{pad(i + 1)}</span>
            <div className="pindex-row__main">
              <h4>{p.title}</h4>
              <span className="pindex-row__kicker">
                {p.kicker}
                {p.status === "building" && <b> · Building now</b>}
              </span>
            </div>
            <p className="pindex-row__desc">{p.description}</p>
            <span className="pindex-row__stack">{p.techStack.slice(0, 3).join(" · ")}</span>
            <span className="pindex-row__year">{p.year ?? "—"}</span>
            <span className="pindex-row__links">
              <Links p={p} />
            </span>
          </StaggerItem>
        ))}
      </Stagger>

      {list.length > INITIAL && (
        <button type="button" className={`projects-more ${expanded ? "is-open" : ""}`} onClick={toggle}>
          {expanded ? "Show fewer" : `Show all ${list.length} projects`}
          <ChevronDown size={16} />
        </button>
      )}

      {preview && <IndexPreview project={hovered} on={previewOn} />}
    </div>
  );
}

export default function Projects() {
  const selected = useMemo(() => SELECTED.map((id) => PROJECTS.find((p) => p.id === id)).filter(Boolean), []);
  return (
    <div className="projects-wrap-new">
      <div className="projects-header has-emblem">
        <div>
          <SplitText text="Selected *work*" className="projects-title" />
          <p className="projects-subtitle">
            Client work at Fin Projukti, full-stack apps, research and robotics.
          </p>
        </div>
        <div className="emblem dust-only" data-dust="orbits" aria-hidden="true" />
      </div>

      <SpreniaCase />
      <AdFilm />
      <Marquee names={selected.map((p) => p.title)} />
      <CurvedWall items={selected} />
      <ProjectIndex />

      <div className="projects-gh">
        <h3 className="pindex__title">
          On <em>GitHub</em>
        </h3>
        <GitHubRepos />
      </div>
    </div>
  );
}
