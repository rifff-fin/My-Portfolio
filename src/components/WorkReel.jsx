import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Maximize2, Plus, Volume2, VolumeX } from "lucide-react";
import { PROJECTS } from "../data/projects";
import { gsap } from "../lib/gsap";
import { useReduced } from "../lib/motionPref";
import { scrollVelocity } from "../lib/smoothScroll";
import tvc from "../assets/work/versa-tvc.mp4";
import tvcPoster from "../assets/work/versa-tvc.webp";

/*
 * The work, moving: one row of the screen recordings of the live sites and the VERSA product
 * film, panning by on its own (faster as you scroll), and under it a band of outline type
 * running the other way: the kinds of things I build. No names on the videos; point at one and
 * the row slows down and it says what it is. A click opens its links (the live site, the code,
 * and for the film: sound or full screen), and the row stops while they are open.
 *
 * No video is ever on screen twice: every tile is a different video, and the tiles are sized
 * (projects.css, from --n) so that one loop of the row is wider than the screen plus a tile.
 */
const byId = (id) => PROJECTS.find((p) => p.id === id);
const site = (id, extra = []) => {
  const p = byId(id);
  if (!p) return null;
  const links = [
    p.liveUrl && { label: "Live site", href: p.liveUrl },
    p.githubUrl && { label: "Code on GitHub", href: p.githubUrl },
    ...extra,
  ].filter(Boolean);
  return { key: id, title: p.title, kind: p.kicker, video: p.video, poster: p.image, links };
};
const WORK = [
  site("fin-projukti"),
  site("sprenia", [
    { label: "Version 1", href: "https://langlok.netlify.app" },
    { label: "The case", to: ".cs" },
  ]),
  site("stepupbd"),
  {
    key: "versa",
    title: "VERSA",
    kind: "Product film, made with AI",
    video: tvc,
    poster: tvcPoster,
    film: true,
    links: [
      { label: "Watch with sound", act: "sound" },
      { label: "Full screen", act: "full" },
    ],
  },
  site("moons-wardrobe"),
  site("artographica"),
].filter(Boolean);

// what I build: my own list, and the services of Fin Projukti (finprojukti.tech)
const KINDS = [
  "E-commerce stores",
  "Portfolio sites",
  "Studio websites",
  "Inventory & POS",
  "NFC smart cards",
  "n8n automation",
  "Apps & dashboards",
  "3D product sites",
  "AI ad films",
  "Brand launch kits",
];

const ICONS = { sound: Volume2, full: Maximize2 };

/** One tile: a muted recording that plays only while it is on screen; a click shows its links. */
function Tile({ item, open, onToggle, onHover, hidden }) {
  const ref = useRef(null);
  const videoRef = useRef(null);
  const [sound, setSound] = useState(false);
  const [near, setNear] = useState(false); // the poster loads only when the row comes near

  useEffect(() => {
    const v = videoRef.current;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play()?.catch(() => {});
      else {
        v.pause();
        if (item.film) {
          v.muted = true;
          setSound(false);
        }
      }
    }, { threshold: 0.25 }); // a sliver at the edge does not play
    io.observe(ref.current);
    const io2 = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "900px 600px" });
    io2.observe(ref.current);
    return () => {
      io.disconnect();
      io2.disconnect();
    };
  }, [item.film]);

  const act = (l) => {
    const v = videoRef.current;
    if (l.act === "sound") {
      v.muted = sound;
      if (!sound) v.play()?.catch(() => {});
      setSound(!sound);
    } else if (l.act === "full") {
      v.muted = false;
      setSound(true);
      v.play()?.catch(() => {});
      v.requestFullscreen?.();
    } else if (l.to) {
      onToggle(false);
      document.querySelector(l.to)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  const tab = hidden ? -1 : undefined;

  return (
    <div ref={ref} className={`reel-tile ${open ? "is-open" : ""}`} onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)}>
      <video ref={videoRef} src={item.video} poster={near ? item.poster : undefined} muted loop playsInline preload="none" disablePictureInPicture aria-hidden="true" />
      <span className="reel-tile__cap" aria-hidden="true">
        <b>{item.title}</b>
        <span>{item.kind}</span>
        {item.film && sound ? <Volume2 size={15} /> : <Plus size={15} />}
      </span>
      <button
        type="button"
        className="reel-tile__hit"
        tabIndex={tab}
        aria-expanded={open}
        aria-label={`${item.title}, ${item.kind}: ${open ? "hide" : "show"} the links`}
        onClick={() => onToggle(!open)}
      />
      {open && (
        <div className="reel-tile__menu">
          <span className="reel-tile__name">
            <b>{item.title}</b>
            {item.kind}
          </span>
          <span className="reel-tile__links">
            {item.links.map((l, i) => {
              if (l.href) {
                return (
                  <a key={l.label} className={`btn ${i ? "ghost" : ""}`} href={l.href} target="_blank" rel="noopener noreferrer" tabIndex={tab}>
                    {l.label} <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                );
              }
              const Icon = l.act === "sound" && sound ? VolumeX : ICONS[l.act] || ArrowDown;
              return (
                <button key={l.label} type="button" className={`btn ${i ? "ghost" : ""}`} onClick={() => act(l)} tabIndex={tab}>
                  {l.act === "sound" && sound ? "Sound off" : l.label} <Icon size={15} aria-hidden="true" />
                </button>
              );
            })}
          </span>
        </div>
      )}
    </div>
  );
}

export default function WorkReel() {
  const reduced = useReduced();
  const rootRef = useRef(null);
  const slow = useRef(0); // a pointed-at tile slows the row
  const [open, setOpen] = useState(null); // the tile whose links are showing (the row stops)
  const openRef = useRef(null);
  openRef.current = open;

  // a click anywhere else, or Esc, puts the links away
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !e.target.closest?.(".reel-tile.is-open") && setOpen(null);
    const esc = (e) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  useEffect(() => {
    if (reduced) return undefined;
    const root = rootRef.current;
    const lanes = [...root.querySelectorAll(".reel-row__track")].map((el, i) => ({ el, x: 0, dir: i % 2 ? 1 : -1, w: 1, speed: 1 }));
    // one loop = from the first set to the second (the gap between them included)
    const measure = () =>
      lanes.forEach((l) => {
        l.w = l.el.children[1].offsetLeft - l.el.children[0].offsetLeft || 1;
      });
    measure();
    document.fonts?.ready.then(measure); // the band's width depends on its font
    let on = false;
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting), { rootMargin: "80px 0px" });
    io.observe(root);
    const tick = (_t, dt) => {
      if (!on) return;
      const v = Math.min(Math.abs(scrollVelocity()), 50);
      lanes.forEach((l, i) => {
        const want = i === 0 && openRef.current ? 0 : i === 0 && slow.current ? 0.12 : 1;
        l.speed += (want - l.speed) * 0.08;
        const step = (0.5 + v * 0.22) * l.speed * (dt / 16.67);
        l.x = (((l.x + l.dir * step) % l.w) - l.w) % l.w; // always in (-w, 0]
        l.el.style.transform = `translate3d(${l.x}px, 0, 0)`;
      });
    };
    gsap.ticker.add(tick);
    window.addEventListener("resize", measure);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      window.removeEventListener("resize", measure);
      lanes.forEach((l) => (l.el.style.transform = ""));
    };
  }, [reduced]);

  return (
    <div className="reel-work" id="work-reel" ref={rootRef}>
      <div className="reel-row" style={{ "--n": WORK.length }}>
        <div className="reel-row__track">
          {/* the row once in a set (wider than the screen), and the set twice, so it loops
              without a seam; both can be clicked, only the first is read out or reached with Tab */}
          {[0, 1].map((copy) => (
            <div className="reel-row__set" key={copy} aria-hidden={copy ? true : undefined}>
              {WORK.map((item) => {
                const id = `${item.key}-${copy}`;
                return (
                  <Tile
                    key={id}
                    item={item}
                    hidden={copy > 0}
                    open={open === id}
                    onToggle={(on) => setOpen(on ? id : null)}
                    onHover={(h) => (slow.current = h ? 1 : 0)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="reel-band">
        <div className="reel-row__track">
          {[0, 1].map((copy) => (
            <ul className="reel-row__set" key={copy} aria-label={copy ? undefined : "What I build"} aria-hidden={copy ? true : undefined}>
              {KINDS.map((k) => (
                <li className="reel-band__item" key={k}>
                  {k}
                  <i aria-hidden="true" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
