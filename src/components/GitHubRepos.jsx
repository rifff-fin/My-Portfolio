import React from "react";
import { ArrowUpRight } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import data from "../data/github.json";
import "../styles/github.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LANG = { JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", CSS: "#663399", HTML: "#e34c26", PHP: "#4F5D95", "Jupyter Notebook": "#DA5B0B" };
const when = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return `${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
};

/**
 * The repositories Rifat pushed to most recently, from a snapshot of github.com taken at build
 * time (scripts/fetch-github.mjs), with a link to the profile.
 */
export default function GitHubRepos() {
  const repos = (data.repos ?? []).filter((r) => r.desc || r.lang).slice(0, 6);
  if (!repos.length) return null;
  const url = `https://github.com/${data.user}`;
  return (
    <div className="gh">
      <a className="gh__who" href={url} target="_blank" rel="noopener noreferrer">
        <FaGithub aria-hidden="true" /> @{data.user} <ArrowUpRight size={13} aria-hidden="true" />
      </a>
      <ul className="gh__repos">
        {repos.map((r) => (
          <li key={r.name}>
            <a href={`${url}/${r.name}`} target="_blank" rel="noopener noreferrer">
              <span className="gh__repo">{r.name}</span>
              {r.desc && <span className="gh__desc">{r.desc}</span>}
              <span className="gh__meta">
                {r.lang && (
                  <>
                    <i style={{ background: LANG[r.lang] || "#999" }} /> {r.lang} ·{" "}
                  </>
                )}
                updated {when(r.updated)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
