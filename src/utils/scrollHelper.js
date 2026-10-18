export { scrollToSection } from "../lib/smoothScroll";

export function getSections() {
  return Array.from(document.querySelectorAll("main section")).map((s) => s.id);
}
