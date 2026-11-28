import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Github } from "lucide-react";
import { SplitText, Stagger, StaggerItem } from "./motion";
import Clip from "./Clip";
import SpreniaCase from "./SpreniaCase";
import WorkReel from "./WorkReel";
import GitHubRepos from "./GitHubRepos";
import { FILTERS, PROJECTS, matchesFilter } from "../data/projects";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import "../styles/projects.css";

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
  const [hovered, setHovered] = useState(null);
  const [previewOn, setPreviewOn] = useState(false);
  const mouse = useMemo(() => window.matchMedia("(hover: hover) and (pointer: fine)").matches, []);
  const preview = mouse && !reduced;

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, PROJECTS.filter((p) => matchesFilter(p, f.id)).length])),
    []
  );
  const list = useMemo(() => PROJECTS.filter((p) => matchesFilter(p, filter)), [filter]);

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
          Every <em>project</em>
        </h3>
        <div className="projects-filters" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-chip ${filter === f.id ? "is-active" : ""}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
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
        {list.map((p, i) => (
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

      {preview && <IndexPreview project={hovered} on={previewOn} />}
    </div>
  );
}

/**
 * Selected work: the Sprénia case, then the work moving past (the recordings and the film),
 * and everything else behind one button: every project, filterable, and the repositories on
 * GitHub.
 */
export default function Projects() {
  const [open, setOpen] = useState(false);
  return (
    <div className="projects-wrap-new">
      <div className="projects-header">
        <SplitText text="Selected *work*" className="projects-title" />
        <p className="projects-subtitle">Client work at Fin Projukti, full-stack apps, research and robotics.</p>
      </div>

      <SpreniaCase />
      <WorkReel />

      <div className={`projects-all ${open ? "is-open" : ""}`}>
        <button
          type="button"
          className="projects-all__btn"
          aria-expanded={open}
          aria-controls="projects-all"
          onClick={() => setOpen((o) => !o)}
        >
          All {PROJECTS.length} projects <span>· GitHub</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id="projects-all"
              className="projects-all__panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              onAnimationComplete={() => ScrollTrigger.refresh()}
            >
              <ProjectIndex />
              <div className="projects-gh">
                <h3 className="pindex__title">
                  On <em>GitHub</em>
                </h3>
                <GitHubRepos />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
