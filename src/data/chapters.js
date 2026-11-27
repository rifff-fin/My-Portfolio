/**
 * The page's chapters, in order. App renders them (with their numbers), the header lists
 * them, and the journey ruler marks them.
 */
export const CHAPTERS = [
  { id: "about", label: "About" },
  { id: "fin-projukti", label: "Fin Projukti" },
  { id: "timeline", label: "Journey" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
];

/** "01", "02", … for the chapter at index i. */
export const chapterNo = (i) => String(i + 1).padStart(2, "0");
