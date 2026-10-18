import { useSyncExternalStore } from "react";

/**
 * The site's one motion setting. It follows the OS (prefers-reduced-motion) until the visitor
 * flips the Motion switch in the header; that choice is remembered. Reduced motion sets
 * html[data-reduced], and the stylesheets key off that attribute instead of the media query,
 * so the switch can override the OS in both directions.
 */
const KEY = "motion";
const query = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set();

let choice = null; // "on" | "off" | null (follow the OS)
try {
  choice = localStorage.getItem(KEY);
} catch {
  choice = null;
}

let reduced = false;

function apply() {
  reduced = choice === "on" ? false : choice === "off" ? true : query.matches;
  document.documentElement.toggleAttribute("data-reduced", reduced);
  listeners.forEach((fn) => fn());
}

apply();
query.addEventListener("change", apply);

export const isReduced = () => reduced;

export function setMotion(on) {
  choice = on ? "on" : "off";
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: the choice lasts for this visit */
  }
  apply();
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** True while motion is reduced (OS setting or the visitor's choice). */
export function useReduced() {
  return useSyncExternalStore(subscribe, isReduced, isReduced);
}
