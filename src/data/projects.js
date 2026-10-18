import langlokImg from "../assets/projects/langlok.jpg";
import finImg from "../assets/projects/finprojukti.jpg";
import ekotroImg from "../assets/projects/ekotro.jpg";
import kaajkaamImg from "../assets/projects/kaajkaam.jpg";
import bdquakeImg from "../assets/projects/bdquake.jpg";
import artographicaImg from "../assets/projects/artographica.jpg";
import autoDrivingCarImg from "../assets/auto driving car.jpg";
import scienceFairImg from "../assets/37th national science fair 2016 15.jpg";
import physicsOlympiad3DImg from "../assets/physics olympiad 3d 2019.jpg";
import creativeTalentImg from "../assets/creative talent hunt 1st 2017.jpg";

/**
 * Every project on the portfolio, newest work first. Sources: github.com/rifff-fin and the
 * live deployments in each repository's README.
 *  - image:  a screenshot of the live site or a real photo; when absent, a drawn cover is
 *            generated from `motif` (components/ProjectCover.jsx)
 *  - status: "building" (in progress) | "live" | undefined
 *  - groups: which filters list the project
 */
const GH = "https://github.com/rifff-fin";

export const PROJECTS = [
  {
    id: "langlok",
    title: "LANGLOK",
    kicker: "Client work · Fin Projukti",
    description:
      "Brand website for LANGLOK natural drinking water in aluminium cans and bottles, custom-branded for hotels, franchises, events and venues. Built for Langlok Int. Company Ltd., Panchagarh.",
    year: "2026",
    status: "building",
    groups: ["web"],
    techStack: ["React", "GSAP", "Lenis", "3D"],
    image: langlokImg,
    liveUrl: "https://langlok.netlify.app",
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
    image: finImg,
    liveUrl: "https://finprojukti.tech",
    githubUrl: `${GH}/fin-projukti-web-portal`,
    featured: true,
  },
  {
    id: "ekotro",
    title: "Ekotro",
    kicker: "Civic tech · CSE471",
    description:
      "একত্র, a civic governance platform: citizens report local issues on a map, officials assign field workers, and everyone follows progress in real time.",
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
    kicker: "Remote job portal",
    description:
      "A MERN remote-job platform for Bangladesh with real-time audio/video calls, screen sharing and notifications over Socket.IO, Cloudinary media storage, LinkedIn-style networking and meeting scheduling.",
    year: "2025",
    status: "live",
    groups: ["web", "fullstack"],
    techStack: ["MongoDB", "Express", "React", "Node.js", "Socket.IO", "Cloudinary"],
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
    kicker: "Video editing agency",
    description:
      "Responsive React website for a video editing agency: portfolio, services and brand identity with smooth animations and infinite scroll.",
    year: "2025",
    status: "live",
    groups: ["web"],
    techStack: ["React", "JavaScript", "CSS"],
    image: artographicaImg,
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
    motif: "kanban",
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
    motif: "dream",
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
    motif: "nfc",
    liveUrl: "https://msdiganto.netlify.app/",
    githubUrl: `${GH}/diganto-nfc-profile`,
  },
  {
    id: "nfc-mannaf",
    title: "Abdul Mannaf NFC Profile",
    kicker: "Fin NFC Card · client",
    description:
      "A sleek NFC-triggered digital portfolio for a Fin NFC card holder: profile, work and one-tap contact links.",
    year: "2026",
    groups: ["web"],
    techStack: ["React", "Vite", "NFC"],
    motif: "nfc",
    liveUrl: null,
    githubUrl: `${GH}/Abdul-Mannaf-nfc-profile`,
  },
  {
    id: "gnn-bert",
    title: "GNN-BERT Music Context",
    kicker: "Research · multimodal ML",
    description:
      "GraphSAGE audio-segment graphs fused with DistilBERT text through cross-attention for tag prediction and valence/arousal regression (FMA, DEAM), plus an InfoNCE audio–caption retriever on MusicCaps, tested against a CNN baseline and a listener study.",
    year: "2026",
    groups: ["ai"],
    techStack: ["PyTorch", "PyTorch Geometric", "DistilBERT", "Python"],
    motif: "neural",
    liveUrl: null,
    githubUrl: `${GH}/GNN-BERT-Multimodal-Music-Context-Understanding`,
  },
  {
    id: "adult-income",
    title: "Adult Income Prediction",
    kicker: "Machine learning · CSE442",
    description:
      "Classification models that predict adult income from census features, with EDA, feature engineering and model comparison.",
    year: "2025",
    groups: ["ai"],
    techStack: ["Python", "Scikit-learn", "Pandas"],
    motif: "chart",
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
    motif: "network",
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
    motif: "network",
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
    motif: "browser",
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
    motif: "waves",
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
    motif: "circuit",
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
    motif: "circuit",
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
    motif: "sonar",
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
