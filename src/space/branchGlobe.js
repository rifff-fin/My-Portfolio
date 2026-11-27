/**
 * The skills globe, grown like the career journey's time path: four main timelines wave round
 * the sphere, every skill branches off the nearest one and curves out to its point, some
 * branches put out a twig, and short extra branches fill the gaps (as on the timeline).
 *
 * `skillPoints(n)` — where the n skills sit (evenly spread over the unit sphere).
 * `globePoints(N, n)` — N points along all of it, [x, y, z, w] each, radius 1. w packs the
 * growth order and the brightness: floor(w) = order 0..8 (main lines first, then branches from
 * base to tip, twigs, extras), fract(w) = brightness. The dust engine gathers points in that
 * order, so the globe grows in; the canvas fallback draws the same points.
 */

const TAU = Math.PI * 2;

export function skillPoints(n) {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) * 2) / n;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963;
    return [Math.cos(th) * r, y, Math.sin(th) * r];
  });
}

// small vector helpers on [x, y, z]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const norm = (a) => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));

// a seeded random, so the globe is the same on every visit
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// a curve on the sphere: a quadratic Bézier through a, c, b, pushed back onto the surface
const bend = (a, c, b, steps) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps;
    return norm(add(add(scale(a, (1 - u) * (1 - u)), c, 2 * u * (1 - u)), b, u * u));
  });

/** All the lines of the globe: { pts: [[x,y,z]…], order: [from, to], bright: [base, tip], weight }. */
export function branchLines(n) {
  const rnd = seeded(7);
  const lines = [];

  // the main timelines: four great circles, evenly turned, each with a slow wave
  const mains = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ].map((v, k) => {
    const nrm = norm(v);
    const e1 = norm(cross(nrm, Math.abs(nrm[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const e2 = cross(nrm, e1);
    const pts = Array.from({ length: 361 }, (_, i) => {
      const th = (i / 360) * TAU;
      const wave = Math.sin(th * 3 + k * 1.7) * 0.045;
      return norm(add(add(scale(e1, Math.cos(th)), e2, Math.sin(th)), nrm, wave));
    });
    lines.push({ pts, order: [0, 2.99], bright: [0.88, 0.98], weight: 1 });
    return { nrm, pts };
  });

  // a branch for every skill, peeling off the nearest timeline and curving out to it
  skillPoints(n).forEach((s, i) => {
    let main = mains[0];
    for (const m of mains) if (Math.abs(dot(s, m.nrm)) < Math.abs(dot(s, main.nrm))) main = m;
    const foot = norm(add(s, main.nrm, -dot(s, main.nrm)));
    const along = norm(cross(main.nrm, foot));
    const d = 0.32 + rnd() * 0.18;
    const start = norm(add(scale(foot, Math.cos(d)), along, -Math.sin(d) * (i % 2 ? 1 : -1)));
    const pts = bend(start, foot, s, 48);
    lines.push({ pts, order: [3, 6.99], bright: [0.55, 0.98], weight: 0.95 });

    // a twig from about half way, to one side
    if (rnd() < 0.55) {
      const j = 20 + Math.floor(rnd() * 12);
      const b = pts[j];
      const dir = norm(add(pts[j + 1], b, -1));
      const side = norm(cross(b, dir));
      const L = 0.12 + rnd() * 0.16;
      const sign = rnd() < 0.5 ? -1 : 1;
      const end = norm(add(add(b, dir, L * 0.7), side, L * sign));
      const mid = norm(add(b, dir, L * 0.5));
      lines.push({ pts: bend(b, mid, end, 16), order: [6, 7.99], bright: [0.45, 0.62], weight: 0.75 });
    }
  });

  // the extra branches: short ones off the timelines, like the time path's
  for (let i = 0; i < 40; i++) {
    const m = mains[i % 4];
    const f = m.pts[Math.floor(rnd() * 360)];
    const t = norm(cross(m.nrm, f));
    const L = 0.18 + rnd() * 0.3;
    const side = rnd() < 0.5 ? -1 : 1;
    const end = norm(add(add(f, t, L * 0.75), m.nrm, side * L));
    const ctl = norm(add(f, t, L * 0.6));
    lines.push({ pts: bend(f, ctl, end, 20), order: [5, 7.99], bright: [0.4, 0.6], weight: 0.6 });
  }
  return lines;
}

export function globePoints(N, n) {
  const rnd = seeded(11);
  const lines = branchLines(n).map((l) => {
    const cum = [0];
    for (let i = 1; i < l.pts.length; i++) {
      const a = l.pts[i - 1];
      const b = l.pts[i];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }
    return { ...l, cum, len: cum[cum.length - 1] };
  });
  const total = lines.reduce((s, l) => s + l.len * l.weight, 0);
  const out = new Float32Array(N * 4);
  const DUST = Math.floor(N * 0.04);
  let k = 0;
  const put = (p, order, bright) => {
    const j = 1 + (rnd() - 0.5) * 0.01;
    out.set([p[0] * j, p[1] * j, p[2] * j, Math.floor(order) + Math.min(0.999, bright)], k * 4);
    k++;
  };

  for (const l of lines) {
    const count = Math.round(((N - DUST) * l.len * l.weight) / total);
    for (let c = 0; c < count && k < N - DUST; c++) {
      const at = rnd() * l.len;
      let i = 1;
      while (i < l.cum.length - 1 && l.cum[i] < at) i++;
      const u0 = l.cum[i - 1];
      const f = (at - u0) / (l.cum[i] - u0 || 1);
      const a = l.pts[i - 1];
      const b = l.pts[i];
      const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      const u = at / l.len;
      put(p, l.order[0] + (l.order[1] - l.order[0]) * u, l.bright[0] + (l.bright[1] - l.bright[0]) * u);
    }
  }
  // a light dusting over the rest of the surface, last
  while (k < N) {
    const y = rnd() * 2 - 1;
    const a = rnd() * TAU;
    const r = Math.sqrt(1 - y * y);
    put([r * Math.cos(a), y, r * Math.sin(a)], 8, 0.15 + rnd() * 0.2);
  }
  return out;
}
