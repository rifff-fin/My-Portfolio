import { LOGO_ARCS, LOGO_BOX, LOGO_CIRCLE, LOGO_FOOT, LOGO_PATH, LOGO_STROKE, LOGO_STROKE_D } from "../brand/finLogo";
import { SKILL_COUNT } from "../data/skills";
import { globePoints } from "./branchGlobe";

/**
 * The shapes the dust takes along the page. Each one is N points, written as
 * [x, y, z, w] into one Float32Array:
 *   x, y  position in "shape units": the shape's box is `box.w` x `box.h`, the longer side 1,
 *         centred on 0, y up
 *   z     depth (3D shapes spin; flat ones keep a little jitter)
 *   w     brightness 0..1 (for the Fin logo: arc length along the stroke, for the step lighting;
 *         for the globe: growth order + brightness, see space/branchGlobe.js)
 * `fill` is roughly how much of the box the points cover, so the engine can thin them out
 * when a shape is drawn small.
 */

const rand = Math.random;
const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;

function canvas2d(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}

/** Picks N pixels with probability ∝ weight, jittered inside the pixel. */
function sampleWeighted(weights, cw, ch, N, onPoint) {
  const cdf = new Float32Array(weights.length);
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    sum += weights[i];
    cdf[i] = sum;
  }
  for (let n = 0; n < N; n++) {
    const r = rand() * sum;
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    onPoint(n, (lo % cw) + rand(), Math.floor(lo / cw) + rand(), lo);
  }
}

/** Box for a cw x ch area with the longer side = 1. */
function boxOf(cw, ch) {
  const m = Math.max(cw, ch);
  return { w: cw / m, h: ch / m, m };
}

/* ---------- the Fin logo (Fin Projukti): the stroke, foot and node ---------- */
function arcAlongLogo(x, y) {
  // nearest point on the centreline → arc length 0..1 (foot = 0, node = 1)
  if (Math.hypot(x - LOGO_CIRCLE.cx, y - LOGO_CIRCLE.cy) <= LOGO_CIRCLE.r + 2) return 1;
  if (y >= LOGO_FOOT.y - 4) return 0;
  let best = Infinity;
  let arc = 0;
  for (let s = 0; s < LOGO_PATH.length - 1; s++) {
    const [ax, ay] = LOGO_PATH[s];
    const [bx, by] = LOGO_PATH[s + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
    const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
    if (d < best) {
      best = d;
      arc = LOGO_ARCS[s] + (LOGO_ARCS[s + 1] - LOGO_ARCS[s]) * t;
    }
  }
  return arc;
}

export function logoShape(N) {
  const k = 0.75; // canvas px per logo px
  const cw = Math.round(LOGO_BOX.w * k);
  const ch = Math.round(LOGO_BOX.h * k);
  const ctx = canvas2d(cw, ch);
  ctx.scale(k, k);
  ctx.translate(-LOGO_BOX.x, -LOGO_BOX.y);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  ctx.lineWidth = LOGO_STROKE;
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(LOGO_STROKE_D));
  ctx.beginPath();
  ctx.arc(LOGO_CIRCLE.cx, LOGO_CIRCLE.cy, LOGO_CIRCLE.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(LOGO_FOOT.x, LOGO_FOOT.y, LOGO_FOOT.w, LOGO_FOOT.h, LOGO_FOOT.r);
  ctx.fill();
  const { data } = ctx.getImageData(0, 0, cw, ch);
  const weights = new Float32Array(cw * ch);
  let covered = 0;
  for (let i = 0; i < weights.length; i++) {
    weights[i] = data[i * 4 + 3] > 128 ? 1 : 0;
    covered += weights[i];
  }
  const box = boxOf(cw, ch);
  const out = new Float32Array(N * 4);
  sampleWeighted(weights, cw, ch, N, (n, px, py) => {
    out[n * 4] = px / box.m - box.w / 2;
    out[n * 4 + 1] = box.h / 2 - py / box.m;
    out[n * 4 + 2] = gauss() * 0.02;
    out[n * 4 + 3] = arcAlongLogo(px / k + LOGO_BOX.x, py / k + LOGO_BOX.y);
  });
  return { pts: out, box, fill: covered / (cw * ch) };
}

/* ---------- the road (the timeline): a long band of dust along the rail ---------- */
export function roadShape(N) {
  const box = { w: 1, h: 0.07 };
  const out = new Float32Array(N * 4);
  for (let n = 0; n < N; n++) {
    const x = rand() - 0.5;
    const core = rand() < 0.55;
    out[n * 4] = x;
    // two whole waves across, so the band joins up where the flow wraps around
    out[n * 4 + 1] = Math.sin(x * Math.PI * 4) * 0.008 + gauss() * (core ? 0.004 : 0.016);
    out[n * 4 + 2] = 0;
    out[n * 4 + 3] = core ? 0.55 + rand() * 0.45 : 0.15 + rand() * 0.35;
  }
  return { pts: out, box, fill: 0.5 };
}

/* ---------- the globe (skills): grown from branches, like the time path (space/branchGlobe.js) ---------- */
export function globeShape(N) {
  const pts = globePoints(N, SKILL_COUNT);
  for (let i = 0; i < N; i++) {
    pts[i * 4] *= 0.5;
    pts[i * 4 + 1] *= 0.5;
    pts[i * 4 + 2] *= 0.5;
  }
  return { pts, box: { w: 1, h: 1 }, fill: 0.3, spin: 0.22 };
}

/* ---------- orbits (projects): three tilted rings around a bright core ---------- */
export function orbitsShape(N) {
  const out = new Float32Array(N * 4);
  const rings = [
    { r: 0.5, tilt: 1.15, turn: 0 },
    { r: 0.44, tilt: 1.15, turn: (Math.PI * 2) / 3 },
    { r: 0.38, tilt: 1.15, turn: (Math.PI * 4) / 3 },
  ];
  for (let n = 0; n < N; n++) {
    const kind = rand();
    let x;
    let y;
    let z;
    let w;
    if (kind < 0.14) {
      // the core
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = 0.075 * Math.cbrt(rand());
      x = s * Math.cos(a) * r;
      y = u * r;
      z = s * Math.sin(a) * r;
      w = 0.85 + rand() * 0.15;
    } else {
      const ring = rings[Math.floor(rand() * 3)];
      const a = rand() * Math.PI * 2;
      const r = ring.r * (1 + gauss() * 0.01);
      // a circle in the XZ plane, tipped up, then turned around Y
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const ty = -Math.sin(ring.tilt) * cz;
      const tz = Math.cos(ring.tilt) * cz;
      x = cx * Math.cos(ring.turn) + tz * Math.sin(ring.turn);
      y = ty;
      z = -cx * Math.sin(ring.turn) + tz * Math.cos(ring.turn);
      w = 0.35 + rand() * 0.55;
    }
    out[n * 4] = x;
    out[n * 4 + 1] = y;
    out[n * 4 + 2] = z;
    out[n * 4 + 3] = w;
  }
  return { pts: out, box: { w: 1, h: 1 }, fill: 0.16, spin: 0.16 };
}

/* ---------- the burst (achievements): a medal of rays ---------- */
export function burstShape(N) {
  const out = new Float32Array(N * 4);
  const RAYS = 36;
  const lens = Array.from({ length: RAYS }, (_, i) => (i % 9 === 0 ? 0.5 : 0.26 + rand() * 0.16));
  for (let n = 0; n < N; n++) {
    const kind = rand();
    let r;
    let a;
    let w;
    if (kind < 0.22) {
      r = 0.1 * Math.sqrt(rand());
      a = rand() * Math.PI * 2;
      w = 0.8 + rand() * 0.2;
    } else if (kind < 0.36) {
      r = 0.15 + gauss() * 0.004;
      a = rand() * Math.PI * 2;
      w = 0.7;
    } else {
      const i = Math.floor(rand() * RAYS);
      a = (i / RAYS) * Math.PI * 2 + Math.PI / 4;
      r = 0.19 + rand() * (lens[i] - 0.19);
      a += gauss() * 0.004;
      w = 0.95 - ((r - 0.19) / 0.31) * 0.6;
    }
    out[n * 4] = Math.cos(a) * r;
    out[n * 4 + 1] = Math.sin(a) * r;
    out[n * 4 + 2] = 0;
    out[n * 4 + 3] = w;
  }
  return { pts: out, box: { w: 1, h: 1 }, fill: 0.2 };
}

/* ---------- the word (the end): "Fin." in the serif italic ---------- */
export async function wordShape(text, N) {
  const font = 'italic 400 200px "Instrument Serif"';
  try {
    await document.fonts.load(font);
  } catch {
    /* falls back to the browser's serif */
  }
  const probe = canvas2d(4, 4);
  probe.font = font;
  const m = probe.measureText(text);
  const cw = Math.ceil(m.width + 40);
  const ch = 230;
  const ctx = canvas2d(cw, ch);
  ctx.font = font;
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 20, 170);
  const { data } = ctx.getImageData(0, 0, cw, ch);
  const weights = new Float32Array(cw * ch);
  let covered = 0;
  for (let i = 0; i < weights.length; i++) {
    weights[i] = data[i * 4 + 3] / 255;
    covered += weights[i] > 0.5 ? 1 : 0;
  }
  const box = boxOf(cw, ch);
  const out = new Float32Array(N * 4);
  sampleWeighted(weights, cw, ch, N, (n, px, py) => {
    out[n * 4] = px / box.m - box.w / 2;
    out[n * 4 + 1] = box.h / 2 - py / box.m;
    out[n * 4 + 2] = gauss() * 0.01;
    out[n * 4 + 3] = 0.7 + rand() * 0.3;
  });
  return { pts: out, box, fill: covered / (cw * ch) };
}
