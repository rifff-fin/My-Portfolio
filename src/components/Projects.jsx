import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ExternalLink, Github } from "lucide-react";
import ProjectCover from "./ProjectCover";
import { SplitText } from "./motion";
import { FILTERS, PROJECTS, matchesFilter } from "../data/projects";
import { scrollToSection } from "../utils/scrollHelper";
import "../styles/projects.css";

const EASE = [0.22, 1, 0.36, 1];
const INITIAL = 9; // cards shown before "Show all"

const gridVariants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const cardVariants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

function ProjectCard({ project: p }) {
  return (
    <motion.article
      variants={cardVariants}
      className={`project-card ${p.featured ? "is-featured" : ""}`}
    >
      <div className="project-card__media">
        {p.image ? (
          <img src={p.image} alt={`${p.title} preview`} loading="lazy" decoding="async" />
        ) : (
          <ProjectCover project={p} />
        )}
        {p.status === "building" && (
          <span className="project-badge is-building">
            <i /> Building now
          </span>
        )}
        {p.status === "live" && (
          <span className="project-badge is-live">
            <i /> Live
          </span>
        )}
      </div>

      <div className="project-card__body">
        <span className="project-card__kicker">
          {p.kicker}
          {p.year ? ` · ${p.year}` : ""}
        </span>
        <h3 className="project-card__title">{p.title}</h3>
        <p className="project-card__desc">{p.description}</p>
        <ul className="project-card__tags" aria-label="Built with">
          {p.techStack.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {(p.liveUrl || p.githubUrl) && (
          <div className="project-card__links">
            {p.liveUrl && (
              <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="is-primary">
                <ExternalLink size={15} /> Live site
              </a>
            )}
            {p.githubUrl && (
              <a href={p.githubUrl} target="_blank" rel="noopener noreferrer">
                <Github size={15} /> Code
              </a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, PROJECTS.filter((p) => matchesFilter(p, f.id)).length])),
    []
  );
  const list = useMemo(() => PROJECTS.filter((p) => matchesFilter(p, filter)), [filter]);
  const shown = expanded ? list : list.slice(0, INITIAL);

  const choose = (id) => {
    setFilter(id);
    setExpanded(false);
  };

  const toggle = () => {
    if (expanded) scrollToSection("projects");
    setExpanded((v) => !v);
  };

  return (
    <div className="projects-wrap-new">
      <div className="projects-header">
        <SplitText text="Featured *projects*" className="projects-title" />
        <p className="projects-subtitle">
          Client work at Fin Projukti, full-stack apps, research and robotics.
        </p>
      </div>

      <div className="projects-filters" role="group" aria-label="Filter projects">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`filter-chip ${filter === f.id ? "is-active" : ""}`}
            aria-pressed={filter === f.id}
            onClick={() => choose(f.id)}
          >
            {f.label}
            <span className="filter-chip__count">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <motion.div
        key={filter}
        className="projects-grid"
        variants={gridVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      >
        {shown.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </motion.div>

      {list.length > INITIAL && (
        <button type="button" className={`projects-more ${expanded ? "is-open" : ""}`} onClick={toggle}>
          {expanded ? "Show fewer" : `Show all ${list.length} projects`}
          <ChevronDown size={16} />
        </button>
      )}
    </div>
  );
}
