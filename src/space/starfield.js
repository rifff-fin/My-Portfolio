import { gsap } from "../lib/gsap";
import { scrollVelocity } from "../lib/smoothScroll";
import { isReduced } from "../lib/motionPref";

/**
 * The starfield behind the whole site, drawn on a 2D canvas from the GSAP ticker (the clock
 * Lenis and ScrollTrigger share). Three depth layers drift with scroll at different speeds,
 * stars twinkle, shooting stars cross now and then, and scroll speed is an input: scroll fast
 * and the stars stretch into hyperspace streaks (as LANGLOK's rain follows scroll speed).
 * Reduced motion: one still frame, redrawn only on resize.
 */
const LAYERS = [
  { density: 0.00017, size: [0.5, 1], speed: 0.03, alpha: 0.5 },
  { density: 0.00008, size: [0.8, 1.4], speed: 0.09, alpha: 0.72 },
  { density: 0.000028, size: [1.3, 2.2], speed: 0.2, alpha: 0.95 },
];
const TINTS = ["#ffffff", "#ffecd6", "#ffd2a8", "#cfe0ff", "#ffaa6e"];

export function createStarfield(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let stars = [];
  const shooters = [];
  let nextShooter = 4;
  let warp = 0;
  let last = performance.now();
  let stillDrawn = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = [];
    LAYERS.forEach((L, layer) => {
      const n = Math.round(w * h * L.density);
      for (let i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: L.size[0] + Math.random() * (L.size[1] - L.size[0]),
          layer,
          tw: Math.random() * Math.PI * 2,
          tf: 0.6 + Math.random() * 1.8,
          color: TINTS[Math.random() < 0.72 ? 0 : 1 + Math.floor(Math.random() * 4)],
        });
      }
    });
    stillDrawn = false;
  };

  const draw = (now) => {
    const t = now / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const reduced = isReduced();
    const v = reduced ? 0 : scrollVelocity();
    void v; // scroll speed no longer streaks the stars (it read as odd moving lines)
    warp = 0;
    const dir = Math.sign(v) || 1;
    const sy = reduced ? 0 : window.scrollY;
    const cx = w / 2;
    const cy = h * 0.45;
    const reach = Math.max(w, h);

    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    for (const s of stars) {
      const L = LAYERS[s.layer];
      let y = (s.y - sy * L.speed) % h;
      if (y < 0) y += h;
      const x = s.x;
      ctx.globalAlpha = L.alpha * (reduced ? 0.85 : 0.55 + 0.45 * Math.sin(t * s.tf + s.tw));
      if (warp > 0.04) {
        // hyperspace: stretch away from the centre, nearer stars stretch more
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy) || 1;
        const len = warp * (10 + s.layer * 26) * (0.35 + d / reach);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.r;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (dx / d) * len, y + (dy / d) * len + dir * len * 0.5);
        ctx.stroke();
      } else if (s.layer === 2) {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(x, y, s.r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = s.color;
        ctx.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r);
      }
    }

    // shooting stars
    if (!reduced && t > nextShooter) {
      shooters.push({
        x: w * (0.35 + Math.random() * 0.65),
        y: h * Math.random() * 0.35,
        vx: -(650 + Math.random() * 450),
        vy: 240 + Math.random() * 200,
        life: 0,
      });
      nextShooter = t + 6 + Math.random() * 9;
    }
    for (let i = shooters.length - 1; i >= 0; i--) {
      const s = shooters[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life > 0.9) {
        shooters.splice(i, 1);
        continue;
      }
      const k = 0.13;
      const tail = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * k, s.y - s.vy * k);
      tail.addColorStop(0, "rgba(255, 243, 230, 1)");
      tail.addColorStop(0.3, "rgba(255, 170, 110, 0.5)");
      tail.addColorStop(1, "rgba(255, 122, 27, 0)");
      ctx.globalAlpha = Math.min(1, (0.9 - s.life) * 3);
      ctx.strokeStyle = tail;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * k, s.y - s.vy * k);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const frame = () => {
    if (document.hidden) return;
    if (isReduced()) {
      if (!stillDrawn) {
        draw(performance.now());
        stillDrawn = true;
      }
      return;
    }
    stillDrawn = false;
    draw(performance.now());
  };

  resize();
  window.addEventListener("resize", resize);
  gsap.ticker.add(frame);

  return () => {
    gsap.ticker.remove(frame);
    window.removeEventListener("resize", resize);
  };
}
