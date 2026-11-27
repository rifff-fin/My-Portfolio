import spreniaVideo from "../assets/work/sprenia-v3.mp4";
import finVideo from "../assets/work/finprojukti.mp4";
import stepupVideo from "../assets/work/stepupbd.mp4";
import moonVideo from "../assets/work/moonswardrobe.mp4";
import artographicaVideo from "../assets/work/artographica.mp4";

/*
 * Riff's world: the stops along the path, in the order of the regular site. Words are the
 * site's own (Hero, About, FinProjukti, Timeline, Skills, data/projects.js, Achievements,
 * Contact, Finale). `at` is the stop's place on the ground [x, z]; Riff walks toward −z.
 * `go` sends the visitor to that chapter of the regular view; `href` opens a link.
 */
export const STATIONS = [
  {
    id: "start",
    n: "00",
    title: "Abdullah Al Rifat",
    kind: "start",
    at: [0, 0],
    text: "Full-stack developer and founder of Fin Projukti. Final semester, CSE at BRAC University. Based in Dhaka, Bangladesh.",
    facts: ["Available full-time from January 2027"],
    go: "hero",
  },
  {
    id: "about",
    n: "01",
    title: "About",
    kind: "sign",
    at: [-7, -15],
    text: "I build and deploy MERN applications end to end, and apply AI/ML (CNNs, GNNs, Transformers, contrastive learning) with Python.",
    facts: ["20+ websites delivered", "17 repositories on GitHub", "3x divisional science fair champion"],
    go: "about",
  },
  {
    id: "fin-projukti",
    n: "02",
    title: "Fin Projukti",
    kind: "logo",
    at: [7, -29],
    text: "The studio I founded and run on my own in Dhaka, building websites, apps, n8n automations and AI solutions for Bangladeshi businesses.",
    facts: ["The end of manual limits.", "The beginning of AI growth."],
    href: "https://finprojukti.tech",
    hrefLabel: "Open finprojukti.tech",
  },
  {
    id: "timeline",
    n: "03",
    title: "The journey",
    kind: "time",
    at: [-6, -44],
    text: "A realm at the end of time: the timelines branch from the throne. Walk through the doors ahead, one per milestone.",
    milestones: [
      ["2016", "National Science Fair champion"],
      ["2019 – 20", "Physics Olympiad champion"],
      ["2022", "B.Sc. CSE at BRAC University"],
      ["2023", "Founded Fin Projukti"],
      ["Dec 2026", "Graduating"],
    ],
    go: "timeline",
  },
  {
    id: "skills",
    n: "04",
    title: "Skills",
    kind: "crates",
    at: [7, -59],
    text: "What I build with. Walk into the crates to push them around.",
    crates: ["React", "TypeScript", "Node.js", "Express", "MongoDB", "Python", "PyTorch", "Three.js", "GSAP", "Socket.IO", "n8n", "Docker"],
    go: "skills",
  },
  {
    id: "projects",
    n: "05",
    title: "Projects",
    kind: "screens",
    at: [0, -76],
    text: "Live sites, playing. Walk up to a screen to see it.",
    screens: [
      { title: "Sprénia", video: spreniaVideo, href: "https://sprenia.com", kicker: "Client work · 2026" },
      { title: "Fin Projukti", video: finVideo, href: "https://finprojukti.tech", kicker: "My company · 2026" },
      { title: "StepUp BD", video: stepupVideo, href: "https://stepupbd.netlify.app", kicker: "Demo store · 2026" },
      { title: "Moon’s Wardrobe", video: moonVideo, href: "https://moonswaredrobe.netlify.app", kicker: "Demo store · 2026" },
      { title: "Artographica", video: artographicaVideo, href: "https://artographica.com", kicker: "Client work · 2025" },
    ],
    go: "projects",
  },
  {
    id: "achievements",
    n: "06",
    title: "Achievements",
    kind: "trophies",
    at: [-7, -95],
    text: "Milestones and recognitions along the way.",
    trophies: [
      ["2016", "National Champion, Bangladesh Science Fair"],
      ["2019", "Physics Olympiad Champion"],
      ["2023", "Autodrive Prize"],
      ["2023 – now", "20+ websites delivered"],
    ],
    go: "achievements",
  },
  {
    id: "contact",
    n: "07",
    title: "Contact",
    kind: "mailbox",
    at: [7, -109],
    text: "Let’s build something together. Send me a little note, I will get back to you.",
    facts: ["rifat.lions.002@gmail.com"],
    href: "mailto:rifat.lions.002@gmail.com",
    hrefLabel: "Write an email",
  },
  {
    id: "fin",
    n: "08",
    title: "Fin.",
    kind: "finale",
    at: [0, -124],
    text: "Not because it’s over, but because every ending begins a new chapter.",
    restart: true,
  },
];
