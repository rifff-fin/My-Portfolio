import React, { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { Trophy, Award, Medal, HeartHandshake } from "lucide-react";
import Modal from "./Modal";
import { SplitText, Stagger, StaggerItem } from "./motion";
import "../styles/achievements.css";

// Import certificate images
import physicsOlympiadMedalImg from "../assets/physics olympiad madal.jpg";
import creativeTalentHunt2016Img from "../assets/creative talent hunt 2016.jpg";
import nationalChildrenAwardImg from "../assets/National Children's Award Competition a.jpg"; // TODO: Verify exact filename
import physicsOlympiad3D2019Img from "../assets/physics olympiad 3d 2019.jpg";
import physicsOlympiadAnotherImg from "../assets/physics olympiad another same com.jpg";
import autodrivePrizeImg from "../assets/autodrive price n.jpg";
import autoDrivingCarImg from "../assets/auto driving car.jpg";
import nationalScienceFairImg from "../assets/37th national science fair 2016 15.jpg";
import creativeTalentHunt2017Img from "../assets/creative talent hunt 1st 2017.jpg";

/* Aligned with the CV's Achievements & Leadership (Abdullah-Al-Rifat-CV.pdf, Nov 2026); certificates where we have them. */
const achievements = [
  {
    id: 15,
    title: "National Champion, Bangladesh Science Fair",
    category: "Competition",
    description: "National Champion at the 37th National Science Fair, 2016.",
    date: "2016",
    icon: Trophy,
    certificateUrl: nationalScienceFairImg,
  },
  {
    id: 17,
    title: "3x State / Divisional Science Fair Champion",
    category: "Competition",
    description: "State and Divisional Science Fair champion in 2016, 2019 and 2020.",
    date: "2016 – 2020",
    icon: Trophy,
    certificateUrl: null,
  },
  {
    id: 9,
    title: "Physics Olympiad Champion",
    category: "Competition",
    description: "Champion of the Physics Olympiad 2019: medal, competition honours and the 3D model project.",
    date: "2019",
    icon: Medal,
    certificateUrl: [physicsOlympiadMedalImg, physicsOlympiadAnotherImg, physicsOlympiad3D2019Img],
  },
  {
    id: 10,
    title: "Creative Talent Hunt Champion",
    category: "Competition",
    description: "Champion of the Creative Talent Hunt in 2016, and again in 2019 and 2020.",
    date: "2016",
    icon: Award,
    certificateUrl: creativeTalentHunt2016Img,
  },
  {
    id: 16,
    title: "Creative Talent Hunt, 1st Place",
    category: "Competition",
    description: "1st place in the Creative Talent Hunt talent competition.",
    date: "2017",
    icon: Trophy,
    certificateUrl: creativeTalentHunt2017Img,
  },
  {
    id: 11,
    title: "National Children's Award, Guitar",
    category: "Competition",
    description: "1st place as a guitarist in the National Children's Award competition.",
    date: "2018",
    icon: Trophy,
    certificateUrl: nationalChildrenAwardImg,
  },
  {
    id: 14,
    title: "Autodrive Prize",
    category: "Project",
    description: "Won the Autodrive Prize for a self-driving RC car with sensors and its own control system.",
    date: "2023",
    icon: Award,
    certificateUrl: [autoDrivingCarImg, autodrivePrizeImg],
  },
  {
    id: 7,
    title: "20+ Websites Delivered",
    category: "Project",
    description: "Delivered 20+ functional websites for local and international clients, from UI/UX design to deployment.",
    date: "2023 – now",
    icon: Award,
    certificateUrl: null,
  },
  {
    id: 18,
    title: "Charity Event Organiser",
    category: "Leadership",
    description: "Organised large-scale social and charity events in the Nilphamari region.",
    date: "Nilphamari",
    icon: HeartHandshake,
    certificateUrl: null,
  },
];

const categoryColors = {
  Competition: "var(--color-accent)",
  Course: "var(--color-primary)",
  Award: "var(--color-accent-alt)",
  Project: "var(--color-text-secondary)",
  Leadership: "var(--color-primary)",
};

const PREVIEW_W = 300; // the floating certificate card, px

/**
 * Hovering an achievement shows its certificate as a floating card that follows the cursor
 * (two certificates fan out). Mouse only; a click, a tap or Enter still opens the full view.
 */
function CertificatePreview({ preview, x, y }) {
  return createPortal(
    <AnimatePresence>
      {preview && (
        <motion.div
          key={preview.id}
          className="cert-preview"
          style={{ x, y }}
          initial={{ opacity: 0, scale: 0.9, rotate: -6 }}
          animate={{ opacity: 1, scale: 1, rotate: -2 }}
          exit={{ opacity: 0, scale: 0.94, rotate: -4 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
        >
          {preview.srcs.slice(0, 2).map((src, i) => (
            <img key={src} src={src} alt="" className={`cert-preview__img cert-preview__img--${i}`} />
          ))}
          <span className="cert-preview__hint">Click to open</span>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default function Achievements() {
  const [selectedAchievement, setSelectedAchievement] = useState(null);
  const [filter, setFilter] = useState("All");
  const [preview, setPreview] = useState(null);
  const mx = useMotionValue(-999);
  const my = useMotionValue(-999);
  const px = useSpring(mx, { stiffness: 260, damping: 26, mass: 0.6 });
  const py = useSpring(my, { stiffness: 260, damping: 26, mass: 0.6 });

  // keep the card beside the cursor and inside the window
  const follow = (e) => {
    const flip = e.clientX + 28 + PREVIEW_W > window.innerWidth;
    mx.set(flip ? e.clientX - PREVIEW_W - 28 : e.clientX + 28);
    my.set(Math.min(e.clientY - 60, window.innerHeight - 260));
  };

  const hoverProps = (achievement) => ({
    onPointerEnter: (e) => {
      if (e.pointerType !== "mouse") return;
      const srcs = [].concat(achievement.certificateUrl);
      follow(e);
      px.jump(mx.get());
      py.jump(my.get());
      setPreview({ id: achievement.id, srcs });
    },
    onPointerMove: (e) => e.pointerType === "mouse" && follow(e),
    onPointerLeave: () => setPreview(null),
  });

  const categories = ["All", "Competition", "Project", "Leadership"].filter(
    (c) => c === "All" || achievements.some((a) => a.category === c)
  );
  const filtered = achievements.filter((a) => filter === "All" || a.category === filter);

  const open = (achievement) => achievement.certificateUrl && setSelectedAchievement(achievement);

  return (
    <div className="achievements-container">
      <div className="achievements-header has-emblem">
        <div>
          <SplitText text="Achievements & *certificates*" className="achievements-title" />
          <p className="achievements-subtitle">
            Milestones and recognitions throughout my journey
          </p>
        </div>
        <div className="emblem dust-only" data-dust="burst" aria-hidden="true" />
      </div>

      {/* Category Filter */}
      <div className="achievements-filters">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`filter-btn ${filter === cat ? "active" : ""}`}
            aria-pressed={filter === cat}
            onClick={() => setFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Achievements Grid */}
      <Stagger key={filter} className="achievements-grid" gap={0.06}>
        {filtered.map((achievement) => {
          const Icon = achievement.icon;
          const hasCert = Boolean(achievement.certificateUrl);
          return (
            <StaggerItem
              key={achievement.id}
              className={`achievement-card ${hasCert ? "has-certificate" : ""}`}
              {...(hasCert && {
                role: "button",
                tabIndex: 0,
                "aria-label": `${achievement.title}: view certificate`,
                onClick: () => open(achievement),
                onKeyDown: (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open(achievement);
                  }
                },
              })}
              {...(hasCert && hoverProps(achievement))}
            >
              <div
                className="achievement-icon-wrapper"
                style={{ borderColor: categoryColors[achievement.category] }}
              >
                <Icon size={32} style={{ color: categoryColors[achievement.category] }} />
              </div>
              <div className="achievement-content">
                <span
                  className="achievement-category"
                  style={{ color: categoryColors[achievement.category] }}
                >
                  {achievement.category}
                </span>
                <h3 className="achievement-name">{achievement.title}</h3>
                <p className="achievement-desc">{achievement.description}</p>
                <span className="achievement-date">{achievement.date}</span>
              </div>
              {hasCert && <div className="achievement-badge">Certificate</div>}
            </StaggerItem>
          );
        })}
      </Stagger>

      <CertificatePreview preview={selectedAchievement ? null : preview} x={px} y={py} />

      {/* Modal */}
      <Modal
        isOpen={!!selectedAchievement}
        onClose={() => setSelectedAchievement(null)}
        title={selectedAchievement?.title}
      >
        {selectedAchievement && (
          <div className="achievement-modal-content">
            <div className="achievement-modal-header">
              <span
                className="achievement-modal-category"
                style={{ color: categoryColors[selectedAchievement.category] }}
              >
                {selectedAchievement.category}
              </span>
              <span className="achievement-modal-date">
                {selectedAchievement.date}
              </span>
            </div>
            <p className="achievement-modal-desc">
              {selectedAchievement.description}
            </p>
            {selectedAchievement.certificateUrl ? (
              <div className="achievement-certificates-container">
                {Array.isArray(selectedAchievement.certificateUrl) ? (
                  selectedAchievement.certificateUrl.map((cert, idx) => (
                    <img
                      key={idx}
                      src={cert}
                      alt={`${selectedAchievement.title} - Certificate ${
                        idx + 1
                      }`}
                      className="achievement-certificate-img"
                    />
                  ))
                ) : (
                  <img
                    src={selectedAchievement.certificateUrl}
                    alt={selectedAchievement.title}
                    className="achievement-certificate-img"
                  />
                )}
              </div>
            ) : (
              <div className="achievement-no-certificate">
                <p>Certificate image will be added soon</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
