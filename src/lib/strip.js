import { useSyncExternalStore } from "react";

/*
 * The film strip (components/Strip.jsx): after the TV the page stops going down and moves
 * sideways through its panels. While it runs (wide screens, motion on), a section inside it
 * has no scroll position of its own: the strip says where on the page each one is reached
 * (anchors, for the dock and the ruler), and tells a panel how far it has travelled
 * (progress, for the time path).
 */
const anchors = new Map(); // section id → () => the scroll position where it is in view
const progress = new Map(); // panel id → (p: 0..1) => void
const subs = new Set();
let active = false;

export const strip = {
  get active() {
    return active;
  },
  setActive(on) {
    if (on === active) return;
    active = on;
    subs.forEach((fn) => fn());
  },
  setAnchor(id, at) {
    anchors.set(id, at);
  },
  clearAnchors() {
    anchors.clear();
  },
  /** where section `id` is reached, or null when it is not in the strip */
  anchor(id) {
    const at = anchors.get(id);
    return at ? at() : null;
  },
  report(id, p) {
    progress.get(id)?.(p);
  },
};

/** a panel hears how far along it is: returns the unsubscribe */
export function onStripProgress(id, fn) {
  progress.set(id, fn);
  return () => {
    if (progress.get(id) === fn) progress.delete(id);
  };
}

/** whether the strip is running (a component lays itself out for it) */
export function useStripActive() {
  return useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => active,
    () => false
  );
}
