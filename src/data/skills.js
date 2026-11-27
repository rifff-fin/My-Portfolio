/*
 * From the CV (Abdullah-Al-Rifat-CV.pdf, Nov 2026). Hardware and Creative come from the earlier CV
 * and the projects on this site. The skills globe (components/SkillGlobe.jsx) and its dust
 * (space/branchGlobe.js) both read this list: one branch per skill.
 */
export const SKILL_GROUPS = [
  { label: "Languages", items: ["JavaScript (ES6+)", "TypeScript", "Python", "SQL", "HTML5", "CSS3"] },
  {
    label: "Frontend",
    items: ["React 19", "Vite", "Tailwind CSS", "Three.js / R3F", "GSAP", "Framer Motion", "Zustand", "TanStack Query"],
  },
  { label: "Backend", items: ["Node.js", "Express", "REST APIs", "Socket.IO", "JWT", "RBAC", "bKash & Pathao APIs"] },
  { label: "Databases", items: ["MongoDB / Mongoose", "MySQL"] },
  {
    label: "AI / ML",
    items: ["PyTorch", "PyTorch Geometric", "Hugging Face Transformers", "scikit-learn", "Pandas", "GNNs", "CNNs", "Contrastive learning"],
  },
  { label: "Automation", items: ["n8n", "WhatsApp automations", "Selenium", "Web scraping"] },
  {
    label: "Tools",
    items: ["Claude Code", "Git / GitHub", "Docker", "Linux", "Postman", "Jest", "Netlify", "Render", "Cloudinary"],
  },
  { label: "Hardware", items: ["Arduino", "ESP32", "NFC (NTAG215)", "Sensors"] },
  { label: "Creative", items: ["Premiere Pro", "Photoshop", "CapCut"] },
];

export const SKILL_COUNT = SKILL_GROUPS.reduce((n, g) => n + g.items.length, 0);
