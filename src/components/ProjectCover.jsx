import React from "react";
import {
  AppWindow,
  BrainCircuit,
  ChartScatter,
  CircuitBoard,
  CloudMoon,
  Network,
  Nfc,
  Radar,
  SquareKanban,
  Waves,
} from "lucide-react";

const ICONS = {
  kanban: SquareKanban,
  dream: CloudMoon,
  nfc: Nfc,
  neural: BrainCircuit,
  chart: ChartScatter,
  network: Network,
  browser: AppWindow,
  waves: Waves,
  circuit: CircuitBoard,
  sonar: Radar,
};

/**
 * A drawn cover for a project with no screenshot or photo: the motif's icon on a warm grid,
 * labelled with the repository it lives in (or the project's kind).
 */
export default function ProjectCover({ project }) {
  const Icon = ICONS[project.motif] ?? AppWindow;
  const label = project.githubUrl
    ? project.githubUrl.replace("https://github.com/", "")
    : project.kicker;
  return (
    <div className={`project-cover project-cover--${project.groups[0]}`} aria-hidden="true">
      <span className="project-cover__icon">
        <Icon size={44} strokeWidth={1.4} />
      </span>
      <span className="project-cover__label">{label}</span>
    </div>
  );
}
