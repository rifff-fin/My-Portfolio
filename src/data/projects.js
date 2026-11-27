import ekotroImg from "../assets/projects/ekotro.jpg";
import kaajkaamImg from "../assets/projects/kaajkaam.jpg";
import bdquakeImg from "../assets/projects/bdquake.jpg";
import spreniaVideo from "../assets/work/sprenia-v3.mp4";
import spreniaPoster from "../assets/work/sprenia-v3.webp";
import finVideo from "../assets/work/finprojukti.mp4";
import finPoster from "../assets/work/finprojukti.webp";
import stepupVideo from "../assets/work/stepupbd.mp4";
import stepupPoster from "../assets/work/stepupbd.webp";
import moonVideo from "../assets/work/moonswardrobe.mp4";
import moonPoster from "../assets/work/moonswardrobe.webp";
import artographicaVideo from "../assets/work/artographica.mp4";
import artographicaPoster from "../assets/work/artographica.webp";
import autoDrivingCarImg from "../assets/auto driving car.jpg";
import scienceFairImg from "../assets/37th national science fair 2016 15.jpg";
import physicsOlympiad3DImg from "../assets/physics olympiad 3d 2019.jpg";
import creativeTalentImg from "../assets/creative talent hunt 1st 2017.jpg";

/**
 * Every project on the portfolio, newest work first. Sources: github.com/rifff-fin, the
 * live deployments in each repository's README, and finprojukti.tech (the studio's client
 * work and demo stores, worded as on that site).
 *  - image:  a screenshot of the live site or a real photo
 *  - video:  a muted screen recording of the live site (with its first frame as `image`);
 *            these play on the curved wall in components/Projects.jsx
 *  - status: "building" (in progress) | "live" | undefined
 *  - groups: which filters list the project
 */
const GH = "https://github.com/rifff-fin";

export const PROJECTS = [
  {
    id: "sprenia",
    title: "Sprénia",
    kicker: "Client work · formerly LANGLOK",
    description:
      "Brand and B2B website for Sprénia, a premium canned-water company: a frontend-heavy React site with a real-time 3D configurator, lazy-loaded, where buyers upload a logo, turn the can or bottle, change colour, size and lettering and request a quote. Also an inventory system for can and bottle stock, and scroll storytelling with GSAP and Lenis.",
    year: "2026",
    status: "building",
    groups: ["web"],
    techStack: ["React", "GSAP", "Three.js", "Lenis"],
    image: spreniaPoster,
    video: spreniaVideo,
    liveUrl: "https://sprenia.com",
    githubUrl: null,
    featured: true,
  },
  {
    id: "fin-projukti",
    title: "Fin Projukti",
    kicker: "My company · studio website",
    description:
      "The studio site of Fin Projukti: a real-time 3D version of the logo, a scroll-driven four-step process, and a live configurator for the Fin NFC card.",
    year: "2026",
    status: "live",
    groups: ["web"],
    techStack: ["React", "TypeScript", "Three.js", "GSAP", "Tailwind"],
    image: finPoster,
    video: finVideo,
    liveUrl: "https://finprojukti.tech",
    githubUrl: `${GH}/fin-projukti-web-portal`,
    featured: true,
  },
  {
    id: "stepupbd",
    title: "StepUp BD",
    kicker: "Solo project · 3D store",
    description:
      "A 3D sneaker store: a real-time 3D hero sneaker, live search and filters over 37 products, cart, wishlist, coupons, demo checkout (bKash, Nagad, card, COD) and order tracking. Behind it, a JWT-protected admin panel (products with Cloudinary uploads, orders, coupons, CSV export) on an MVC Express API with server-side pricing and rate limiting.",
    year: "2026",
    status: "live",
    groups: ["web"],
    techStack: ["React 19", "TypeScript", "Three.js (R3F)", "Zustand", "Express 5", "MongoDB", "Cloudinary", "JWT"],
    image: stepupPoster,
    video: stepupVideo,
    liveUrl: "https://stepupbd.netlify.app",
    githubUrl: `${GH}/StepUp-BD`,
  },
  {
    id: "moons-wardrobe",
    title: "Moon’s Wardrobe",
    kicker: "Demo store · Fin Projukti",
    description:
      "A saree store for Bangladesh, in English and Bangla: shop by weave or occasion, quick view, wishlist, cart, Cash on Delivery checkout and order tracking. A demo: payments are simulated.",
    year: "2026",
    status: "live",
    groups: ["web"],
    techStack: ["React", "TypeScript", "Node.js", "Express", "MongoDB"],
    image: moonPoster,
    video: moonVideo,
    liveUrl: "https://moonswaredrobe.netlify.app",
    githubUrl: `${GH}/e-commerce-website-saree-`,
  },
  {
    id: "ekotro",
    title: "Ekotro",
    kicker: "Civic tech · team of 4",
    description:
      "একত্র, a civic governance platform: complaint tracking, live comments, official announcements, an officer dashboard and admin analytics. I led the API integration, role-based routes for 6 user roles, the complaint lifecycle, real-time updates and deployment, and wrote 42 of the team’s 54 commits.",
    year: "2026",
    status: "live",
    groups: ["web", "fullstack"],
    techStack: ["React", "Node.js", "MongoDB", "Socket.io", "Leaflet"],
    image: ekotroImg,
    liveUrl: "https://ekotro.netlify.app",
    githubUrl: `${GH}/Ekotro-Bringing-Governance-Together-Web-app-`,
  },
  {
    id: "kaajkaam",
    title: "KAAJ KAAM",
    kicker: "Remote job portal · team of 4",
    description:
      "A MERN remote-job portal for Bangladesh. As lead contributor (37 of 74 commits) I built the real-time chat (Socket.IO server, chat API, message model, UI) and the job posting and browsing flows; the platform adds video calls, screen sharing and Jest API tests.",
    year: "2025",
    status: "live",
    groups: ["web", "fullstack"],
    techStack: ["MongoDB", "Express", "React", "Node.js", "Socket.IO", "Cloudinary", "Jest"],
    image: kaajkaamImg,
    liveUrl: "https://kaajkaam.netlify.app/",
    githubUrl: `${GH}/KAAJ_KAAM-A-Remote-job-portal-for-Bangladesh`,
  },
  {
    id: "bdquake",
    title: "BDQuake Alert",
    kicker: "Real-time safety",
    description:
      "Real-time earthquake monitoring and instant email alerts for Bangladesh, powered by USGS data, with a live map and your own magnitude threshold.",
    year: "2025",
    status: "live",
    groups: ["web", "fullstack"],
    techStack: ["React", "Leaflet", "Node.js", "MongoDB", "USGS API"],
    image: bdquakeImg,
    liveUrl: "https://bdquakealert.netlify.app/",
    githubUrl: `${GH}/BDquake-alert`,
  },
  {
    id: "artographica",
    title: "Artographica Studios",
    kicker: "Client work · Fin Projukti",
    description:
      "The website of Artographica, a Dhaka studio for video, web and software: its services, showreels and client results, with motion throughout. Built and deployed in React; before that, in 2022–23, I ran its social media and video editing.",
    year: "2025",
    status: "live",
    groups: ["web"],
    techStack: ["React", "JavaScript", "CSS"],
    image: artographicaPoster,
    video: artographicaVideo,
    liveUrl: "https://artographica.com",
    githubUrl: `${GH}/VideoEditingAgencyWebsite`,
  },
  {
    id: "thesisflow",
    title: "ThesisFlow",
    kicker: "MERN · thesis management",
    description:
      "The whole thesis lifecycle in one system: supervisor discovery, groups, document review, real-time chat, a Kanban task board, defence scheduling and QR certificates.",
    year: "2025",
    groups: ["fullstack"],
    techStack: ["MongoDB", "Express", "React", "Node.js", "Socket.io", "RBAC"],
    liveUrl: null,
    githubUrl: `${GH}/thesisflow-mern`,
  },
  {
    id: "dreamweave",
    title: "Dreamweave",
    kicker: "Paid work · team project",
    description:
      "A dream-sharing social platform: post dreams with locations, a real-time feed, trend analytics with heatmaps, friends and achievement badges.",
    year: "2026",
    groups: ["fullstack"],
    techStack: ["React", "TypeScript", "Tailwind", "Express", "MongoDB"],
    liveUrl: null,
    githubUrl: `${GH}/Dreamweave`,
  },
  {
    id: "nfc-diganto",
    title: "Diganto NFC Profile",
    kicker: "Fin NFC Card · client",
    description:
      "A mobile-first digital profile that opens when someone taps a Fin NFC smart card: contact, education and socials, no app needed.",
    year: "2026",
    status: "live",
    groups: ["web"],
    techStack: ["React", "Vite", "NFC"],
    liveUrl: "https://msdiganto.netlify.app/",
    githubUrl: `${GH}/diganto-nfc-profile`,
  },
  {
    id: "gnn-bert",
    title: "GNN-BERT Music Context",
    kicker: "Deep learning · team of 4",
    description:
      "GraphSAGE/GAT graphs of 5-second audio segments (mel, chroma, MFCC) fused with DistilBERT text embeddings through cross-attention for multi-label music tagging, and an InfoNCE dual encoder for caption-to-audio retrieval on MusicCaps, with CNN-baseline ablations.",
    year: "2026",
    groups: ["ai"],
    techStack: ["PyTorch", "PyTorch Geometric", "Hugging Face", "Python"],
    liveUrl: null,
    githubUrl: `${GH}/GNN-BERT-Multimodal-Music-Context-Understanding`,
  },
  {
    id: "adult-income",
    title: "Adult Income Prediction",
    kicker: "Machine learning · CSE442",
    description:
      "Predicts adult income from census features: EDA, feature engineering, model comparison, and a PyTorch neural network at 86% accuracy (ROC-AUC 0.93).",
    year: "2025",
    groups: ["ai"],
    techStack: ["Python", "PyTorch", "Scikit-learn", "Pandas"],
    liveUrl: null,
    githubUrl: `${GH}/Adult-Income-Prediction-Project-CSE442`,
  },
  {
    id: "icc-network",
    title: "ICC Cricket World Cup 2027 Network",
    kicker: "Enterprise network design",
    description:
      "A 5-nation WAN in Cisco Packet Tracer: VLSM over 1,000+ hosts, RIPv2 with route redistribution, floating static failover, central DNS and DHCP relay.",
    year: "2026",
    groups: ["network"],
    techStack: ["Cisco Packet Tracer", "VLSM", "RIPv2", "DNS / DHCP"],
    liveUrl: null,
    githubUrl: `${GH}/cricket-world-cup-network-design`,
  },
  {
    id: "ecommerce-network",
    title: "E-Commerce Logistics Network",
    kicker: "Enterprise network design",
    description:
      "Six operational centres linked over a WAN: VLSM, RIPv2, recursive and floating static routes, redistribution, DNS, web, email and DHCP services.",
    year: "2026",
    groups: ["network"],
    techStack: ["Cisco Packet Tracer", "VLSM", "RIPv2", "Static routing"],
    liveUrl: null,
    githubUrl: `${GH}/ecommerce-logistics-network-design`,
  },
  {
    id: "research-mate",
    title: "Research Mate Finder",
    kicker: "Web app · CSE370",
    description:
      "Helps students find research topics, save them, chat with other researchers and organise ideas.",
    year: "2025",
    groups: ["fullstack"],
    techStack: ["PHP", "MySQL", "JavaScript"],
    liveUrl: null,
    githubUrl: `${GH}/Top-Research-Mate-Finder-WebApp`,
  },
  {
    id: "underwater",
    title: "Underwater Treasure Game",
    kicker: "3D computer graphics",
    description:
      "A 3D underwater exploration and treasure-hunting game built from scratch with OpenGL.",
    year: "2025",
    groups: ["creative"],
    techStack: ["Python", "OpenGL", "3D Graphics"],
    liveUrl: null,
    githubUrl: `${GH}/Underwater-Treasure-Game-3D-Computer-Graphics`,
  },
  {
    id: "rc-car",
    title: "Self-Driving RC Car",
    kicker: "Robotics · Autodrive Prize",
    description:
      "Arduino-based autonomous car with corner detection and RC control capabilities. Won the Autodrive Prize.",
    year: "2023",
    groups: ["robotics"],
    techStack: ["Arduino", "C++", "IR Sensors"],
    image: autoDrivingCarImg,
    liveUrl: null,
    githubUrl: null,
  },
  {
    id: "soccer-robot",
    title: "Soccer Robot",
    kicker: "Robotics",
    description: "Arduino-controlled soccer bot with ball tracking and kicking mechanism.",
    groups: ["robotics"],
    techStack: ["Arduino", "C++", "Sensors"],
    liveUrl: null,
    githubUrl: null,
  },
  {
    id: "line-follower",
    title: "Line Following Robot",
    kicker: "Robotics",
    description: "Autonomous line-following bot using IR sensors and a PID control algorithm.",
    groups: ["robotics"],
    techStack: ["Arduino", "C++", "IR Sensors"],
    liveUrl: null,
    githubUrl: null,
  },
  {
    id: "distance-sensor",
    title: "Arduino Distance Sensor",
    kicker: "Robotics",
    description: "Ultrasonic sonar sensor project for accurate distance measurement using Arduino.",
    groups: ["robotics"],
    techStack: ["Arduino", "C++", "Ultrasonic Sensor"],
    liveUrl: null,
    githubUrl: null,
  },
  {
    id: "science-fair",
    title: "37th National Science Fair Project",
    kicker: "Science · 1st place",
    description: "1st Place winning project in the 37th National Science Fair 2016.",
    year: "2016",
    groups: ["creative"],
    techStack: ["Physics", "Experimentation"],
    image: scienceFairImg,
    liveUrl: null,
    githubUrl: null,
  },
  {
    id: "olympiad-model",
    title: "Physics Olympiad 3D Model",
    kicker: "Science",
    description: "3D Physics project for the Olympiad competition 2019.",
    year: "2019",
    groups: ["creative"],
    techStack: ["Physics", "3D Modeling"],
    image: physicsOlympiad3DImg,
    liveUrl: null,
    githubUrl: null,
  },
  {
    id: "talent-hunt",
    title: "Creative Talent Hunt Performance",
    kicker: "Music",
    description: "Musical performance project for Creative Talent Hunt competitions.",
    groups: ["creative"],
    techStack: ["Guitar", "Music"],
    image: creativeTalentImg,
    liveUrl: null,
    githubUrl: null,
  },
];

export const FILTERS = [
  { id: "all", label: "All" },
  { id: "live", label: "Live" },
  { id: "web", label: "Web" },
  { id: "fullstack", label: "Full-stack" },
  { id: "ai", label: "AI & ML" },
  { id: "network", label: "Networking" },
  { id: "robotics", label: "Robotics" },
  { id: "creative", label: "Science & Art" },
];

export const matchesFilter = (p, filter) =>
  filter === "all" ||
  (filter === "live" ? Boolean(p.liveUrl) : p.groups.includes(filter));
