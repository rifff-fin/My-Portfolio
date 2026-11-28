import React, { useRef, useState } from "react";
import { useInView } from "framer-motion";
import { ArrowUpRight, Award, Car, Guitar, HeartHandshake, Medal, Trophy } from "lucide-react";
import Modal from "./Modal";
import MotionIcon from "./MotionIcon";
import { SplitText } from "./motion";
import "../styles/achievements.css";

import physicsOlympiadMedalImg from "../assets/physics olympiad madal.jpg";
import creativeTalentHunt2016Img from "../assets/creative talent hunt 2016.jpg";
import nationalChildrenAwardImg from "../assets/National Children's Award Competition a.jpg";
import physicsOlympiad3D2019Img from "../assets/physics olympiad 3d 2019.jpg";
import physicsOlympiadAnotherImg from "../assets/physics olympiad another same com.jpg";
import autodrivePrizeImg from "../assets/autodrive price n.jpg";
import autoDrivingCarImg from "../assets/auto driving car.jpg";
import nationalScienceFairImg from "../assets/37th national science fair 2016 15.jpg";
import creativeTalentHunt2017Img from "../assets/creative talent hunt 1st 2017.jpg";

/* From the CV's Achievements & Leadership (Abdullah-Al-Rifat-CV.pdf, Nov 2026), one card per
   honour (the repeats of one competition folded together), latest first; the photos (the
   certificates and medals themselves) open on a click. */
const AWARDS = [
  {
    id: "autodrive",
    when: "2023",
    title: "Autodrive Prize",
    note: "A self-driving RC car with its own sensors and control system.",
    icon: Car,
    certs: [autoDrivingCarImg, autodrivePrizeImg],
  },
  {
    id: "science-fair",
    when: "2016 – 2020",
    title: "Science Fair, National Champion",
    note: "National Champion at the 37th National Science Fair (2016); State and Divisional champion in 2016, 2019 and 2020.",
    icon: Trophy,
    certs: [nationalScienceFairImg],
  },
  {
    id: "talent-hunt",
    when: "2016 – 2020",
    title: "Creative Talent Hunt, Champion",
    note: "Champion in 2016, 2019 and 2020, and 1st place in 2017.",
    icon: Award,
    certs: [creativeTalentHunt2016Img, creativeTalentHunt2017Img],
  },
  {
    id: "physics",
    when: "2019",
    title: "Physics Olympiad, Champion",
    note: "The medal, the competition honours and a 3D model project.",
    icon: Medal,
    certs: [physicsOlympiadMedalImg, physicsOlympiadAnotherImg, physicsOlympiad3D2019Img],
  },
  {
    id: "guitar",
    when: "2018",
    title: "National Children’s Award, Guitar",
    note: "1st place as a guitarist.",
    icon: Guitar,
    certs: [nationalChildrenAwardImg],
  },
  {
    id: "charity",
    when: "Nilphamari",
    title: "Charity events, organiser",
    note: "Large-scale social and charity events in the Nilphamari region.",
    icon: HeartHandshake,
    certs: [],
  },
];
/** One honour, small: its icon, when, what, a line on it; a click opens the certificate. */
function Card({ a, onOpen }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const [hot, setHot] = useState(false);
  const n = a.certs.length;
  const body = (
    <>
      <span className="ac__top">
        <span className="ac__ic">
          <MotionIcon icon={a.icon} drawn={seen} play={hot} size={20} />
        </span>
        <span className="ac__when">{a.when}</span>
      </span>
      <span className="ac__title">{a.title}</span>
      <span className="ac__note">{a.note}</span>
      {n > 0 && (
        <span className="ac__open">
          {n > 1 ? `View ${n} certificates` : "View certificate"} <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      )}
    </>
  );
  const hover = { onPointerEnter: () => setHot(true), onPointerLeave: () => setHot(false) };
  return (
    <li className="ac" ref={ref}>
      {n > 0 ? (
        <button type="button" className="ac__in" onClick={() => onOpen(a)} {...hover}>
          {body}
        </button>
      ) : (
        <div className="ac__in" {...hover}>
          {body}
        </div>
      )}
    </li>
  );
}

/**
 * Achievements: six small cards, latest first. Each icon draws itself in as the cards come
 * into view; the certificates are not on the page, a click opens them.
 */
export default function Achievements() {
  const [open, setOpen] = useState(null);

  return (
    <div className="achievements-container">
      <div className="achievements-header">
        <SplitText text="Achievements & *certificates*" className="achievements-title" />
        <p className="achievements-subtitle">Science fairs, olympiads, music and robotics, from 2016 to 2023.</p>
      </div>

      <ol className="acs">
        {AWARDS.map((a) => (
          <Card a={a} key={a.id} onOpen={setOpen} />
        ))}
      </ol>

      <Modal isOpen={!!open} onClose={() => setOpen(null)} title={open?.title}>
        {open && (
          <div className="achievement-modal-content">
            <p className="achievement-modal-desc">
              <span className="achievement-modal-date">{open.when}</span> · {open.note}
            </p>
            <div className="achievement-certificates-container">
              {open.certs.map((src, k) => (
                <img key={src} src={src} alt={`${open.title}: certificate ${k + 1}`} className="achievement-certificate-img" />
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
