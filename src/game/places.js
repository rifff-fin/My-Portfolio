import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TetrahedronGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { labelTexture, textPlane } from "./kit";
import { GEM } from "./gems";
import { hoodedFigure } from "./figures";

/*
 * The worlds of the gems, one built at a time (the Bifrost builds the next while its flash hides
 * the cut, and the last one is taken down). Each is a small place to walk round, with its own
 * sky, haze and light, a Bifrost pad, and a gem behind a little task:
 *
 *   Power   — The Drowned Temple: ruins on a violet lake. Light three braziers to open the orb.
 *   Space   — The Frozen Moon: ice, auroras, a ringed giant. Wake three pylons to melt the ice.
 *   Reality — The Crimson Wastes: red dunes under a huge sun. Three gems; two are illusions.
 *   Mind    — The Golden City: a marble plaza in the clouds. Follow the light to free the gem.
 *   Time    — The Clockwork Grove: gears in the sky. The gem runs round a clock; catch it.
 *   Soul    — The Peak of Mist: a summit under an eclipse, and the Ferryman. It is traded.
 *
 * Every place sits at the same spot, far from the path and the realm: only one exists at once.
 */
export const ANCHOR = { x: 700, z: 0 };
export const PAD_Z = 9.5;

/* ---------- painting ---------- */
const paint = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const disc = (g, x, y, r, fill) => {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const haze = (g, x, y, r, rgb, a) => {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, `rgba(${rgb},${a})`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
/** a sky for the dome: a vertical gradient (the horizon is halfway down), then more painted on */
const skyTexture = (stops, more) =>
  paint(1024, 512, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([k, c]) => v.addColorStop(k, c));
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    more?.(g, w, h);
  });
// curtains of an aurora round the sky
const aurora = (g, w, h, rnd, colors) => {
  colors.forEach((rgb, k) => {
    const base = h * (0.33 + k * 0.035);
    const ph = rnd() * 6;
    for (let x = 0; x < w; x += 2) {
      const y = base + Math.sin(x * 0.011 + ph) * 18 + Math.sin(x * 0.031 + ph * 2) * 7;
      const len = 40 + Math.sin(x * 0.02 + ph) * 22;
      const a = 0.16 + 0.12 * Math.sin(x * 0.05 + ph);
      const grd = g.createLinearGradient(0, y - len, 0, y);
      grd.addColorStop(0, `rgba(${rgb},0)`);
      grd.addColorStop(1, `rgba(${rgb},${Math.max(0, a)})`);
      g.fillStyle = grd;
      g.fillRect(x, y - len, 2, len);
    }
  });
};
/** soft clouds that tile (mist, the sea of clouds) */
const cloudTexture = (rgb, n = 90, seed = 7) => {
  const t = paint(512, 512, (g, w, h) => {
    const rnd = seeded(seed);
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 30 + rnd() * 90;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) haze(g, x + dx, y + dy, r, rgb, 0.12 + rnd() * 0.12);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};

/* ---------- the gem ---------- */
export function makeGem(glow, color, size = 0.3) {
  const group = new Group();
  const coreMat = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8, roughness: 0.2, metalness: 0.1, flatShading: true, toneMapped: false });
  const core = new Mesh(new OctahedronGeometry(size, 0), coreMat);
  core.scale.y = 1.4;
  const haloMat = new SpriteMaterial({ map: glow, color, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new Sprite(haloMat);
  halo.scale.setScalar(size * 7);
  group.add(core, halo);
  return {
    group,
    core,
    halo,
    spin(t) {
      core.rotation.y = t * 1.6;
      haloMat.opacity = 0.7 + Math.sin(t * 4) * 0.15;
    },
    dispose() {
      core.geometry.dispose();
      coreMat.dispose();
      haloMat.dispose();
    },
  };
}

/* ---------- what every place is made with ---------- */
function shell(ctx, id) {
  const { scene, glow } = ctx;
  const AX = ANCHOR.x;
  const AZ = ANCHOR.z;
  const group = new Group();
  group.position.set(AX, 0, AZ);
  scene.add(group);
  const own = [];
  const solids = [];
  const walk = [];
  const dust = [];
  const keep = new Set(); // what a snap here leaves alone (the land, the water, the far sky)
  const mat = (o) => {
    const m = new MeshStandardMaterial(o);
    own.push(m);
    return m;
  };
  const basic = (o) => {
    const m = new MeshBasicMaterial(o);
    own.push(m);
    return m;
  };
  const glowMat = (color, opacity = 1) => basic({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide });
  const add = (geo, m, x, y, z, { cast = true, land = false, parent = group } = {}) => {
    const o = new Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    parent.add(o);
    if (land) keep.add(o);
    else if (parent === group) dust.push(o);
    return o;
  };
  const sprite = (color, size, x, y, z, opacity = 1, parent = group) => {
    const m = new SpriteMaterial({ map: glow, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    own.push(m);
    const s = new Sprite(m);
    s.scale.setScalar(size);
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  };
  // drifting motes (snow, sand, fireflies): local to the place, wrapped in a box round it
  const motes = ({ n, color, size, box = [40, 14, 40], y0 = 0, opacity = 0.85 }) => {
    const pos = new Float32Array(n * 3);
    const rnd = seeded(n + 3);
    for (let i = 0; i < n; i++) pos.set([(rnd() - 0.5) * box[0], y0 + rnd() * box[1], (rnd() - 0.5) * box[2]], i * 3);
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(pos, 3));
    const m = new PointsMaterial({ map: glow, color, size, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
    own.push(m);
    const pts = new Points(geo, m);
    pts.frustumCulled = false;
    group.add(pts);
    return { pts, pos, box, y0, attr: geo.attributes.position };
  };
  return {
    id,
    gem: GEM[id],
    ctx,
    AX,
    AZ,
    group,
    own,
    solids,
    walk,
    dust,
    keep,
    mat,
    basic,
    glowMat,
    add,
    sprite,
    motes,
    block: (x, z, r) => solids.push({ x: AX + x, z: AZ + z, r }),
    circle: (x, z, r) => walk.push({ c: true, x: AX + x, z: AZ + z, r }),
    lane: (x1, z1, x2, z2, r) => walk.push({ c: false, x1: AX + x1, z1: AZ + z1, x2: AX + x2, z2: AZ + z2, r }),
  };
}

/** a thin beam of light from a to b (local points) */
function beamBetween(P, a, b, color, r = 0.07) {
  const d = new Vector3().subVectors(b, a);
  const m = new Mesh(new CylinderGeometry(r, r, 1, 6, 1, true), P.glowMat(color, 0.85));
  m.scale.y = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
  P.group.add(m);
  return m;
}

/** keep a point on the walkable ground: inside one of the circles or lanes, or pulled back to the nearest */
function clampTo(walk, p) {
  let best = null;
  let bd = Infinity;
  for (const s of walk) {
    let cx;
    let cz;
    if (s.c) {
      cx = s.x;
      cz = s.z;
    } else {
      const dx = s.x2 - s.x1;
      const dz = s.z2 - s.z1;
      const k = Math.max(0, Math.min(1, ((p.x - s.x1) * dx + (p.z - s.z1) * dz) / (dx * dx + dz * dz || 1)));
      cx = s.x1 + dx * k;
      cz = s.z1 + dz * k;
    }
    const d = Math.hypot(p.x - cx, p.z - cz);
    if (d <= s.r) return;
    if (d - s.r < bd) {
      bd = d - s.r;
      best = { cx, cz, d, r: s.r };
    }
  }
  if (best) {
    const k = (best.r - 0.001) / (best.d || 1);
    p.x = best.cx + (p.x - best.cx) * k;
    p.z = best.cz + (p.z - best.cz) * k;
  }
}

/* =====================================================================
   POWER — The Drowned Temple
   ===================================================================== */
function drownedTemple(P, taken) {
  const { add, mat, glowMat, sprite, block, circle, lane, group } = P;
  const { glow } = P.ctx;
  const color = P.gem.color;
  const sky = skyTexture(
    [
      [0, "#06030c"],
      [0.3, "#170a28"],
      [0.44, "#3d1a56"],
      [0.5, "#7a3a80"],
      [0.53, "#33163f"],
      [0.7, "#120818"],
      [1, "#06030a"],
    ],
    (g, w, h) => {
      const rnd = seeded(5);
      haze(g, w * 0.75, h * 0.44, 150, "190,110,255", 0.32);
      haze(g, w * 0.75, h * 0.43, 26, "248,238,255", 1);
      disc(g, w * 0.75, h * 0.43, 15, "#fbf6ff");
      for (let i = 0; i < 80; i++) {
        g.fillStyle = `rgba(${18 + rnd() * 30},${8 + rnd() * 14},${30 + rnd() * 30},${0.35 + rnd() * 0.45})`;
        g.beginPath();
        g.ellipse(rnd() * w, h * 0.3 + rnd() * h * 0.17, 60 + rnd() * 170, 5 + rnd() * 13, 0, 0, Math.PI * 2);
        g.fill();
      }
      haze(g, w * 0.75, h * 0.56, 160, "170,90,230", 0.22);
    }
  );

  const stone = mat({ color: "#5e5570", roughness: 0.85, flatShading: true });
  const stoneDark = mat({ color: "#2f283c", roughness: 0.9, flatShading: true });
  const bronze = mat({ color: "#7a5a3a", metalness: 0.7, roughness: 0.45 });
  const water = mat({ color: "#26143f", emissive: "#160828", roughness: 0.08, metalness: 0.5 });

  add(new PlaneGeometry(320, 320), water, 0, -0.34, 0, { cast: false, land: true }).rotation.x = -Math.PI / 2;
  // the pad's isle and the causeway to the temple
  add(new CylinderGeometry(4.2, 4.7, 1, 11), stone, 0, -0.48, PAD_Z, { cast: false, land: true });
  circle(0, PAD_Z, 3.9);
  for (let z = 6.8, i = 0; z > -1.2; z -= 1.12, i++) {
    const s = add(new BoxGeometry(2.7, 0.5, 1.02), i % 3 === 1 ? stoneDark : stone, (i % 2 ? 0.06 : -0.06), -0.23, z, { land: true });
    s.rotation.y = ((i % 3) - 1) * 0.04;
  }
  lane(0, 7.5, 0, -1, 1.55);
  // the temple's floor, its columns (some fallen), the altar
  const T = { x: 0, z: -6.6 };
  add(new CylinderGeometry(6.2, 6.7, 1.2, 12), stone, T.x, -0.58, T.z, { cast: false, land: true });
  circle(T.x, T.z, 5.9);
  const cols = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31;
    if (Math.sin(a) > 0.72) continue; // the way in, from the causeway
    const x = T.x + Math.cos(a) * 5.25;
    const z = T.z + Math.sin(a) * 5.25;
    const whole = i % 3 !== 1;
    const h = whole ? 5.2 : 1.4 + (i % 2) * 1.6;
    const c = add(new CylinderGeometry(0.38, 0.45, h, 9), stone, x, h / 2, z);
    if (!whole) c.rotation.z = ((i % 2) - 0.5) * 0.12;
    else add(new BoxGeometry(1.05, 0.32, 1.05), stoneDark, x, h + 0.16, z);
    cols.push({ x, z, whole, h });
    block(x, z, 0.55);
    if (!whole) {
      const drum = add(new CylinderGeometry(0.38, 0.4, 1.3, 9), stone, x + Math.cos(a) * 1.4, 0.36, z + Math.sin(a) * 1.4);
      drum.rotation.set(Math.PI / 2, 0, a);
    }
  }
  // lintels between the standing columns, next to each other
  for (let i = 0; i < cols.length; i++) {
    const a = cols[i];
    const b = cols[(i + 1) % cols.length];
    if (!a.whole || !b.whole || Math.hypot(a.x - b.x, a.z - b.z) > 3.6) continue;
    const l = add(new BoxGeometry(Math.hypot(a.x - b.x, a.z - b.z) + 1, 0.42, 0.8), stoneDark, (a.x + b.x) / 2, 5.73, (a.z + b.z) / 2);
    l.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  }
  add(new CylinderGeometry(1.05, 1.3, 0.95, 8), stoneDark, T.x, 0.47, T.z);
  add(new CylinderGeometry(1.1, 1.1, 0.12, 8), P.ctx.mats.gold, T.x, 0.98, T.z);
  block(T.x, T.z, 1.3);

  // the orb on the altar: two halves of dark metal round the gem
  const orbMat = mat({ color: "#3b3148", metalness: 0.9, roughness: 0.3, emissive: "#3a0e66", emissiveIntensity: 0.55 });
  const halves = [0, 1].map((k) => {
    const h = add(new SphereGeometry(0.72, 24, 14, k * Math.PI, Math.PI), orbMat, T.x, 1.85, T.z);
    h.rotation.y = Math.PI / 2;
    return h;
  });
  const seam = add(new TorusGeometry(0.73, 0.03, 6, 32), glowMat(color), T.x, 1.85, T.z, { cast: false });
  const gem = taken ? null : makeGem(glow, color);
  if (gem) {
    gem.group.position.set(T.x, 1.85, T.z);
    group.add(gem.group);
  }
  const altarGlow = sprite(color, 6, T.x, 2.1, T.z, 0.25);

  // three braziers on isles off the causeway, one across stepping stones
  const B = [
    { x: -8.6, z: 2 },
    { x: 8.6, z: 2 },
    { x: 8.4, z: -8.8 },
  ];
  for (const b of B) {
    add(new CylinderGeometry(2.5, 2.85, 1, 9), stone, b.x, -0.48, b.z, { cast: false, land: true });
    circle(b.x, b.z, 2.3);
  }
  for (const s of [-1, 1]) {
    for (let x = 1.9; x < 6.6; x += 1.05) add(new BoxGeometry(0.98, 0.4, 1.5), stoneDark, s * x, -0.2, 2 + Math.sin(x * 3) * 0.06, { land: true });
    lane(s * 1.2, 2, s * 6.6, 2, 1);
  }
  const stones = [
    [9.7, -1.2],
    [10, -3.7],
    [9.4, -6.2],
  ];
  stones.forEach(([x, z]) => add(new CylinderGeometry(0.95, 1.05, 0.8, 7), stone, x, -0.38, z, { land: true }));
  lane(8.6, 2, 9.7, -1.2, 1);
  lane(9.7, -1.2, 10, -3.7, 1);
  lane(10, -3.7, 9.4, -6.2, 1);
  lane(9.4, -6.2, 8.4, -8.8, 1);
  const braziers = B.map((b) => {
    add(new CylinderGeometry(0.45, 0.58, 0.3, 8), stoneDark, b.x, 0.15, b.z);
    add(new CylinderGeometry(0.1, 0.15, 1.05, 6), bronze, b.x, 0.82, b.z);
    add(new CylinderGeometry(0.58, 0.26, 0.42, 10, 1, true), bronze, b.x, 1.48, b.z);
    block(b.x, b.z, 0.6);
    const flame = add(new ConeGeometry(0.32, 1, 8, 1, true), glowMat(color, 0.9), b.x, 2.05, b.z, { cast: false });
    flame.visible = false;
    const halo = sprite(color, 3, b.x, 2.0, b.z, 0);
    return { ...b, lit: false, flame, halo };
  });
  // the fire starts in one brazier; Riff carries it from there, and it does not last
  const CARRY = 6.5;
  let carry = 0;
  let lit = 0;
  if (gem) {
    braziers[0].lit = true;
    braziers[0].flame.visible = true;
    lit = 1;
  }
  const handFire = sprite(color, 1.5, 0, -50, 0, 0);
  const handFlame = add(new ConeGeometry(0.13, 0.42, 7, 1, true), glowMat(color, 0.95), 0, -50, 0, { cast: false });

  // far ruins standing in the lake
  const rnd = seeded(11);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rnd() * 0.3;
    if (Math.sin(a) > 0.55) continue; // not between you and the camera
    const r = 24 + rnd() * 22;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 6;
    const h = 7 + rnd() * 9;
    const lean = (rnd() - 0.5) * 0.25;
    const p1 = add(new CylinderGeometry(0.8, 1, h, 8), stoneDark, x - 1.6, h / 2 - 1, z, { cast: false });
    p1.rotation.z = lean;
    if (rnd() > 0.35) {
      add(new CylinderGeometry(0.8, 1, h * 0.9, 8), stoneDark, x + 1.6, h * 0.45 - 1, z, { cast: false }).rotation.z = lean;
      add(new BoxGeometry(5, 0.8, 1.6), stoneDark, x, h * 0.9 - 0.6, z, { cast: false }).rotation.z = lean * 0.5;
    }
  }
  // rings on the water
  const ripples = Array.from({ length: 6 }, (_, i) => {
    const m = add(new RingGeometry(0.55, 0.62, 28), glowMat("#d8b8ff", 0), 0, -0.3, 0, { cast: false });
    m.rotation.x = -Math.PI / 2;
    return { m, t: i * 0.7 };
  });

  let open = 0; // the orb opening, 0 → 1
  let bolt = 0;
  let nextBolt = 5;
  const place = {
    sky,
    fog: { color: "#1b0f2a", near: 20, far: 92 },
    light: { sky: "#c4a8ff", ground: "#1a0d22", sun: "#c8a8ff", fill: "#ff8ad8", hemi: 0.9, sunI: 1.7 },
    stars: true,
    flash: 0,
    taskText: P.gem.task,
    near(p) {
      if (Math.hypot(p.x - (P.AX + T.x), p.z - (P.AZ + T.z)) > 3.4) return null;
      if (!gem) return { title: "The altar", text: "Empty now. The Power gem is on your glove." };
      if (open > 0) return { title: "The Power gem", text: "The orb is open. Take the gem." };
      return lit < 3
        ? {
            title: "The Power gem",
            text: `Only fire from all three braziers opens the orb. Take the flame from a lit one and carry it to the next before it dies (${lit}/3 lit).`,
          }
        : { title: "The Power gem", text: carry > 0 ? "Hold the fire to the orb." : "All three burn. Bring their fire here." };
    },
    update(dt, t, camera, p) {
      const ev = [];
      const lx = p.x - P.AX;
      const lz = p.z - P.AZ;
      for (const b of braziers) {
        const close = gem && open === 0 && Math.hypot(lx - b.x, lz - b.z) < 2.1;
        if (close && b.lit && carry < CARRY - 0.4) {
          if (carry <= 0) ev.push({ type: "carry" });
          carry = CARRY;
        } else if (close && !b.lit && carry > 0) {
          b.lit = true;
          b.flame.visible = true;
          lit++;
          carry = CARRY;
          ev.push({ type: "rune", what: "Brazier", n: lit, of: 3 });
        }
        if (b.lit) {
          b.flame.scale.set(1 + Math.sin(t * 9 + b.x) * 0.12, 1 + Math.sin(t * 13 + b.z) * 0.2, 1);
          b.halo.material.opacity = 0.75 + Math.sin(t * 7 + b.x) * 0.15;
        }
      }
      if (carry > 0) {
        carry = Math.max(0, carry - dt);
        if (!carry) ev.push({ type: "out", text: "The fire went out" });
      }
      // the fire of all three, held to the orb, opens it
      if (gem && open === 0 && lit === 3 && carry > 0 && Math.hypot(lx - T.x, lz - T.z) < 3.3) {
        open = 0.001;
        carry = 0;
        ev.push({ type: "free", id: P.id });
      }
      if (open > 0 && open < 1) open = Math.min(1, open + dt * 0.8);
      // the flame over Riff while he carries it, smaller as it dies
      const k = carry / CARRY;
      handFire.visible = handFlame.visible = carry > 0;
      if (carry > 0) {
        handFire.position.set(lx, 2.3, lz);
        handFire.scale.setScalar(0.7 + k * 1.1);
        handFire.material.opacity = 0.45 + k * 0.45 + Math.sin(t * 17) * 0.08;
        handFlame.position.set(lx, 2.2, lz);
        handFlame.scale.set(0.6 + k * 0.7, (0.6 + k * 0.7) * (1 + Math.sin(t * 13) * 0.15), 0.6 + k * 0.7);
      }
      const e = open * open * (3 - 2 * open);
      halves[0].position.x = T.x - e * 0.9;
      halves[1].position.x = T.x + e * 0.9;
      halves[0].position.y = halves[1].position.y = 1.85 - e * 0.35;
      halves[0].rotation.z = e * 1.25;
      halves[1].rotation.z = -e * 1.25;
      seam.material.opacity = 0.9 - e * 0.9;
      altarGlow.material.opacity = 0.25 + e * 0.5;
      if (gem && gem.group.parent === group) {
        gem.group.position.y = 1.85 + e * (0.95 + Math.sin(t * 2) * 0.12);
        gem.group.visible = e > 0.05;
        gem.spin(t);
        if (open >= 1 && Math.hypot(p.x - (P.AX + T.x), p.z - (P.AZ + T.z)) < 3.2) ev.push({ type: "gem", id: P.id, mesh: gem.group, gem });
      }
      for (const r of ripples) {
        r.t += dt;
        const k = (r.t % 4.2) / 4.2;
        if (k < dt / 4.2 + 0.001) r.m.position.set(-16 + Math.random() * 32, -0.3, -18 + Math.random() * 30);
        r.m.scale.setScalar(1 + k * 4);
        r.m.material.opacity = (1 - k) * 0.35;
      }
      // the storm: now and then, lightning
      nextBolt -= dt;
      if (nextBolt < 0) {
        bolt = 0.5;
        nextBolt = 6 + Math.random() * 8;
      }
      bolt = Math.max(0, bolt - dt);
      place.flash = bolt > 0.38 || (bolt > 0.12 && bolt < 0.22) ? 1 : 0;
      if (place.flash && bolt > 0.48) ev.push({ type: "thunder" });
      return ev;
    },
    gemObj: gem,
  };
  return place;
}

/* =====================================================================
   SPACE — The Frozen Moon
   ===================================================================== */
function frozenMoon(P, taken) {
  const { add, mat, basic, sprite, block, circle, group } = P;
  const { glow, small } = P.ctx;
  const color = P.gem.color;
  const sky = skyTexture(
    [
      [0, "#01030a"],
      [0.33, "#041026"],
      [0.46, "#0d2c52"],
      [0.5, "#3a6c98"],
      [0.53, "#10263e"],
      [1, "#02060e"],
    ],
    (g, w, h) => {
      const rnd = seeded(9);
      aurora(g, w, h, rnd, ["60,255,200", "90,180,255", "170,120,255"]);
      for (let i = 0; i < 600; i++) {
        g.fillStyle = `rgba(220,235,255,${0.3 + rnd() * 0.6})`;
        g.fillRect(rnd() * w, rnd() * h * 0.46, 1.4, 1.4);
      }
    }
  );
  // the ringed giant over the ice
  const planetTex = paint(512, 256, (g, w, h) => {
    const bands = ["#a9c8e8", "#7fa6d0", "#c9def2", "#5f86b8", "#94b8de", "#d8e8f8", "#6f94c4"];
    bands.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, (i / bands.length) * h, w, h / bands.length + 1);
    });
  });
  P.own.push(planetTex);
  const planet = add(new SphereGeometry(42, 40, 20), basic({ map: planetTex, fog: false }), -70, 24, -210, { cast: false, land: true });
  planet.rotation.z = 0.3;
  const ring = add(new RingGeometry(54, 74, 96), basic({ color: "#cfe2ff", transparent: true, opacity: 0.35, side: DoubleSide, fog: false, depthWrite: false }), -70, 24, -210, { cast: false, land: true });
  ring.rotation.set(-1.3, 0.2, 0);

  const snow = mat({ color: "#b9cbe0", roughness: 0.95 });
  const ice = mat({ color: "#9ccaff", emissive: "#1c4ea8", emissiveIntensity: 0.38, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92, flatShading: true });
  const rock = mat({ color: "#2a3446", roughness: 0.9, flatShading: true });
  add(new CylinderGeometry(90, 90, 1, 48), snow, 0, -0.5, 0, { cast: false, land: true });
  circle(0, -0.5, 13.3);
  // drifts
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const r = 4 + (i % 4) * 2.6;
    const d = add(new SphereGeometry(1.6 + (i % 3) * 0.6, 12, 8), snow, Math.cos(a) * r, -0.1, Math.sin(a) * r - 1, { cast: false, land: true });
    d.scale.y = 0.18;
  }
  // a ring of ice spikes, leaning out
  const n = small ? 24 : 38;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.sin(a) > 0.42) continue; // the camera's side stays open
    const r = 14.6 + ((i * 7) % 5) * 0.8;
    const h = 2.4 + ((i * 13) % 7) * 0.9;
    const s = add(new ConeGeometry(0.55 + ((i * 5) % 4) * 0.25, h, 5), ice, Math.cos(a) * r, h / 2 - 0.2, Math.sin(a) * r - 0.5);
    s.rotation.set(Math.sin(a) * 0.22, i, -Math.cos(a) * 0.22);
  }
  for (let i = 0; i < 5; i++) {
    const a = 0.9 + i * 1.25;
    const x = Math.cos(a) * 7.5;
    const z = Math.sin(a) * 7.5 - 1;
    if (z > 5) continue;
    const c = add(new OctahedronGeometry(0.7, 0), ice, x, 0.6, z);
    c.scale.y = 1.8;
    block(x, z, 0.6);
  }

  // the gem frozen in a block of ice
  const M = { x: 0, z: -6 };
  const block1 = add(new BoxGeometry(1.8, 3.3, 1.8), mat({ color: "#bfe4ff", emissive: "#2a6ad0", emissiveIntensity: 0.35, roughness: 0.05, transparent: true, opacity: 0.55 }), M.x, 1.65, M.z);
  add(new CylinderGeometry(1.6, 1.8, 0.3, 8), rock, M.x, 0.15, M.z);
  block(M.x, M.z, 1.3);
  const gem = taken ? null : makeGem(glow, color);
  if (gem) {
    gem.group.position.set(M.x, 1.6, M.z);
    group.add(gem.group);
  }
  sprite(color, 5, M.x, 1.7, M.z, 0.3);

  // three pylons with runes that wake when you touch them
  const Y = [
    { x: -9.2, z: 0.5 },
    { x: 9.2, z: 0.5 },
    { x: 0, z: -12.4 },
  ];
  const top = new Vector3(M.x, 2.9, M.z);
  const pylons = Y.map((y) => {
    add(new BoxGeometry(0.8, 3.4, 0.8), rock, y.x, 1.7, y.z);
    const strip = add(new BoxGeometry(0.16, 2.6, 0.84), basic({ color: "#0e1e38" }), y.x, 1.7, y.z, { cast: false });
    const crystal = add(new OctahedronGeometry(0.28, 0), basic({ color: "#2a3a5a" }), y.x, 3.75, y.z, { cast: false });
    block(y.x, y.z, 0.65);
    const beam = beamBetween(P, new Vector3(y.x, 3.75, y.z), top, color, 0.06);
    beam.visible = false;
    const halo = sprite(color, 2.4, y.x, 3.75, y.z, 0);
    return { ...y, on: false, left: 0, strip, crystal, beam, halo };
  });
  // a woken pylon falls asleep again when the cold wins: all three have to be awake at once
  const WAKE = 13;
  const sleep = (y) => {
    y.on = false;
    y.strip.material.color.set("#0e1e38");
    y.crystal.material.color.set("#2a3a5a");
    y.beam.visible = false;
    y.halo.material.opacity = 0;
  };
  // shards for when the ice breaks
  const shardGeo = new TetrahedronGeometry(0.22, 0);
  const shards = Array.from({ length: 14 }, () => {
    const m = new Mesh(shardGeo, ice);
    m.visible = false;
    group.add(m);
    return { m, v: new Vector3() };
  });
  const fall = P.motes({ n: small ? 260 : 520, color: "#eef6ff", size: 0.16, box: [44, 16, 44], y0: 0 });

  let woke = 0;
  let freed = false;
  let melt = 0; // the ice going, 0 → 1
  const place = {
    /** the ice: Riff slides */
    slippery: true,
    sky,
    fog: { color: "#0b1c30", near: 24, far: 105 },
    light: { sky: "#b0ccff", ground: "#1a2a40", sun: "#d8e8ff", fill: "#6a9aff", hemi: 1, sunI: 1.9 },
    stars: true,
    flash: 0,
    taskText: P.gem.task,
    near(p) {
      if (Math.hypot(p.x - (P.AX + M.x), p.z - (P.AZ + M.z)) > 3.2) return null;
      if (!gem) return { title: "The ice", text: "Melted. The Space gem is on your glove." };
      return !freed
        ? { title: "The Space gem", text: `Frozen in the ice. Wake all three frost pylons; each falls asleep again after ${WAKE} seconds, and the ice is slippery (${woke}/3).` }
        : { title: "The Space gem", text: "The ice is gone. Take the gem." };
    },
    update(dt, t, camera, p) {
      const ev = [];
      let cold = false;
      for (const y of pylons) {
        if (!y.on && gem && !freed && Math.hypot(p.x - (P.AX + y.x), p.z - (P.AZ + y.z)) < 2.1) {
          y.on = true;
          y.left = WAKE;
          woke++;
          y.strip.material.color.set(color);
          y.crystal.material.color.set("#e8f4ff");
          y.beam.visible = true;
          ev.push({ type: "rune", what: "Pylon", n: woke, of: 3 });
          if (woke === 3) {
            freed = true;
            ev.push({ type: "free", id: P.id });
            shards.forEach((s, i) => {
              s.m.visible = true;
              s.m.position.set(M.x + (Math.random() - 0.5) * 1.4, 0.5 + Math.random() * 2.8, M.z + (Math.random() - 0.5) * 1.4);
              const a = (i / shards.length) * Math.PI * 2;
              s.v.set(Math.cos(a) * (2 + Math.random() * 3), 3 + Math.random() * 4, Math.sin(a) * (2 + Math.random() * 3));
            });
          }
        }
        if (y.on && !freed) {
          y.left -= dt;
          if (y.left <= 0) cold = true;
        }
        if (y.on) {
          // fading as the cold comes back
          const k = freed ? 1 : Math.max(0.15, y.left / WAKE);
          y.halo.material.opacity = (0.7 + Math.sin(t * (freed ? 5 : 5 + (1 - k) * 20) + y.x) * 0.2) * k;
          y.beam.material.opacity = (0.55 + Math.sin(t * 9 + y.x) * 0.25) * k;
        }
      }
      if (cold) {
        pylons.forEach(sleep);
        woke = 0;
        ev.push({ type: "wrong", text: "The pylons froze again" });
      }
      if (freed && melt < 1) {
        melt = Math.min(1, melt + dt * 1.2);
        block1.scale.setScalar(1 + melt * 0.15);
        block1.material.opacity = 0.55 * (1 - melt);
        if (melt >= 1) {
          block1.visible = false;
          pylons.forEach((y) => (y.beam.visible = false));
        }
      }
      for (const s of shards) {
        if (!s.m.visible) continue;
        s.v.y -= 14 * dt;
        s.m.position.addScaledVector(s.v, dt);
        s.m.rotation.x += dt * 6;
        if (s.m.position.y < 0.1) s.m.visible = false;
      }
      if (gem && gem.group.parent === group) {
        gem.group.position.y = 1.6 + melt * (0.3 + Math.sin(t * 2) * 0.12);
        gem.spin(t);
        if (melt >= 1 && Math.hypot(p.x - (P.AX + M.x), p.z - (P.AZ + M.z)) < 3.2) ev.push({ type: "gem", id: P.id, mesh: gem.group, gem });
      }
      // the snow falls round Riff
      const { pos, box, attr } = fall;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] -= dt * (1 + (i % 7) * 0.12);
        pos[i] += Math.sin(t + i) * dt * 0.3;
        if (pos[i + 1] < 0) pos[i + 1] += box[1];
      }
      attr.needsUpdate = true;
      ring.rotation.z = t * 0.01;
      return ev;
    },
    gemObj: gem,
  };
  return place;
}

/* =====================================================================
   REALITY — The Crimson Wastes
   ===================================================================== */
function crimsonWastes(P, taken) {
  const { add, mat, glowMat, sprite, block, circle, group } = P;
  const { glow, small } = P.ctx;
  const color = P.gem.color;
  const sky = skyTexture(
    [
      [0, "#0a0203"],
      [0.3, "#2a0608"],
      [0.44, "#7a1a12"],
      [0.5, "#ff6a2a"],
      [0.53, "#5a1408"],
      [0.72, "#1e0504"],
      [1, "#080102"],
    ],
    (g, w, h) => {
      haze(g, w * 0.75, h * 0.47, 230, "255,90,40", 0.42);
      const grd = g.createRadialGradient(w * 0.75, h * 0.47, 0, w * 0.75, h * 0.47, 62);
      grd.addColorStop(0, "#ffd9a0");
      grd.addColorStop(0.7, "#ff7a3a");
      grd.addColorStop(1, "#ff4a1e");
      disc(g, w * 0.75, h * 0.47, 62, grd);
      const rnd = seeded(4);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(60,8,6,${0.25 + rnd() * 0.35})`;
        g.fillRect(rnd() * w, h * 0.4 + rnd() * h * 0.1, 80 + rnd() * 240, 1 + rnd() * 3);
      }
    }
  );

  // the dunes: flat where you walk, rising all round
  const seg = small ? 56 : 84;
  const duneGeo = new PlaneGeometry(220, 220, seg, seg);
  duneGeo.rotateX(-Math.PI / 2);
  const dp = duneGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i);
    const z = dp.getZ(i);
    const r = Math.hypot(x, z + 1);
    const k = Math.min(1, Math.max(0, (r - 14) / 10));
    const dunes = Math.sin(x * 0.14 + z * 0.05) * 1.3 + Math.sin(z * 0.2 - x * 0.07) * 0.9 + Math.sin((x + z) * 0.33) * 0.3;
    dp.setY(i, k * k * (dunes + 1.6 + (r - 14) * 0.32) + (1 - k) * Math.sin(x * 0.7) * Math.sin(z * 0.6) * 0.04);
  }
  duneGeo.computeVertexNormals();
  add(duneGeo, mat({ color: "#54281c", roughness: 0.95, flatShading: true }), 0, -0.02, 0, { cast: false, land: true });
  circle(0, -1, 13.8);

  // black obelisks, leaning
  const obsidian = mat({ color: "#170909", roughness: 0.45, metalness: 0.5, emissive: "#3a0505", emissiveIntensity: 0.45 });
  const rnd = seeded(17);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rnd() * 0.4;
    if (Math.sin(a) > 0.6) continue;
    const r = 17 + rnd() * 12;
    const h = 7 + rnd() * 7;
    const o = add(new BoxGeometry(0.9, h, 0.9), obsidian, Math.cos(a) * r, h / 2 + 1, Math.sin(a) * r - 1);
    o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3);
  }
  // rocks hanging in the air, cracked with red light
  const crack = mat({ color: "#3a1410", roughness: 0.9, flatShading: true, emissive: "#ff2a1a", emissiveIntensity: 0.35 });
  const floaters = Array.from({ length: 6 }, (_, i) => {
    const a = i * 1.1 + 0.4;
    const m = add(new DodecahedronGeometry(0.9 + (i % 3) * 0.6, 0), crack, Math.cos(a) * (11 + i), 6 + (i % 3) * 2.5, Math.sin(a) * (11 + i) - 6, { cast: false });
    return { m, y: m.position.y, s: 0.4 + i * 0.1 };
  });
  // the aether: red ribbons winding round the plain
  const ribbonTex = paint(256, 32, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      g.fillStyle = `rgba(255,${40 + Math.sin(x * 0.08) * 30},${50 + Math.sin(x * 0.05) * 20},${0.35 + 0.35 * Math.sin(x * 0.09) ** 2})`;
      g.fillRect(x, 0, 1, h);
    }
  });
  ribbonTex.wrapS = RepeatWrapping;
  ribbonTex.repeat.set(6, 1);
  P.own.push(ribbonTex);
  const ribbonMat = glowMat("#ff3a48", 0.5);
  ribbonMat.map = ribbonTex;
  const ribbons = [0, 1].map((k) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2 * 1.5 + k * 2;
      const r = 9 + Math.sin(i * 0.5 + k) * 2.2;
      pts.push(new Vector3(Math.cos(a) * r * 1.25, 7 + Math.sin(i * 0.4 + k * 3) * 1.6 + k * 1.8, Math.sin(a) * r * 1.25 - 4));
    }
    const m = add(new TubeGeometry(new CatmullRomCurve3(pts, true), 160, 0.07, 5, true), ribbonMat, 0, 0, 0, { cast: false });
    return m;
  });
  const sand = P.motes({ n: small ? 220 : 420, color: "#ff8a5a", size: 0.13, box: [50, 7, 50], y0: 0.1, opacity: 0.7 });

  // three gems on three plinths; two are illusions
  const S = [
    { x: -5.6, z: -6.4 },
    { x: 0, z: -9.2 },
    { x: 5.6, z: -6.4 },
  ];
  const real = Math.floor(Math.random() * 3);
  const stoneMat = mat({ color: "#2a1212", roughness: 0.8, flatShading: true });
  const plinths = S.map((s, i) => {
    add(new CylinderGeometry(0.62, 0.78, 1.3, 6), stoneMat, s.x, 0.65, s.z);
    add(new CylinderGeometry(0.7, 0.7, 0.08, 6), P.ctx.mats.gold, s.x, 1.32, s.z);
    block(s.x, s.z, 0.7);
    const fake = i !== real;
    const g = taken ? null : makeGem(glow, color);
    if (g) {
      g.group.position.set(s.x, 1.95, s.z);
      // the tell: a lie casts no shadow
      g.core.castShadow = !fake;
      group.add(g.group);
    }
    const puff = sprite("#ff4a3a", 1, s.x, 1.95, s.z, 0);
    return { ...s, fake, g, puff, burst: 0, gone: false };
  });
  const gem = plinths[real].g;

  const place = {
    sky,
    fog: { color: "#1c0806", near: 22, far: 96 },
    light: { sky: "#e8b0a0", ground: "#1e0606", sun: "#ffb48a", fill: "#b04060", hemi: 0.85, sunI: 2 },
    stars: false,
    flash: 0,
    taskText: P.gem.task,
    near(p) {
      const d = Math.hypot(p.x - P.AX, p.z - (P.AZ - 7.5));
      if (d > 6.5) return null;
      if (!gem) return { title: "The plinths", text: "Empty. The Reality gem is on your glove." };
      return { title: "The Reality gem", text: "Three gems, two of them lies. Look closely: a lie casts no shadow. Walk up to the one you trust." };
    },
    update(dt, t, camera, p) {
      const ev = [];
      for (const pl of plinths) {
        if (!pl.g || pl.gone) continue;
        const d = Math.hypot(p.x - (P.AX + pl.x), p.z - (P.AZ + pl.z));
        if (pl.burst > 0) {
          pl.burst += dt * 1.6;
          pl.g.group.scale.setScalar(1 + pl.burst * 2);
          pl.g.core.material.opacity = 1 - pl.burst;
          pl.g.core.material.transparent = true;
          pl.g.halo.material.opacity = 0.8 * (1 - pl.burst);
          pl.puff.scale.setScalar(1 + pl.burst * 5);
          pl.puff.material.opacity = 0.9 * (1 - pl.burst);
          if (pl.burst >= 1) {
            pl.gone = true;
            pl.g.group.visible = false;
            pl.puff.visible = false;
          }
          continue;
        }
        if (pl.g.group.parent !== group) continue;
        pl.g.group.position.y = 1.95 + Math.sin(t * 2 + pl.x) * 0.12;
        pl.g.spin(t + pl.x);
        if (pl.fake) pl.g.halo.material.opacity *= 0.85 + Math.random() * 0.3; // and they shimmer, a little
        if (d < 2.3) {
          if (pl.fake) {
            pl.burst = 0.001;
            ev.push({ type: "illusion" });
          } else ev.push({ type: "gem", id: P.id, mesh: pl.g.group, gem: pl.g });
        }
      }
      floaters.forEach((f) => {
        f.m.position.y = f.y + Math.sin(t * f.s + f.y) * 0.5;
        f.m.rotation.y = t * f.s * 0.5;
      });
      ribbons.forEach((r, k) => (r.rotation.y = t * (k ? -0.05 : 0.07)));
      ribbonTex.offset.x = -t * 0.12;
      const { pos, box, attr } = sand;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] += dt * (2.2 + (i % 5) * 0.4);
        if (pos[i] > box[0] / 2) pos[i] -= box[0];
      }
      attr.needsUpdate = true;
      return ev;
    },
    gemObj: gem,
    // the illusions are this place's too
    extra: plinths.filter((pl) => pl.fake && pl.g).map((pl) => pl.g),
  };
  return place;
}

/* =====================================================================
   MIND — The Golden City
   ===================================================================== */
function goldenCity(P, taken) {
  const { add, mat, basic, glowMat, sprite, block, circle, group } = P;
  const { glow, small } = P.ctx;
  const color = P.gem.color;
  const sky = skyTexture(
    [
      [0, "#1d2a5a"],
      [0.28, "#5a4d86"],
      [0.42, "#e0906a"],
      [0.48, "#ffd9a0"],
      [0.5, "#fff1d2"],
      [0.56, "#f4c890"],
      [0.75, "#c08a6a"],
      [1, "#5a3d52"],
    ],
    (g, w, h) => {
      haze(g, w * 0.75, h * 0.47, 200, "255,240,200", 0.55);
      disc(g, w * 0.75, h * 0.47, 24, "#fffaf0");
      const rnd = seeded(23);
      for (let i = 0; i < 120; i++) haze(g, rnd() * w, h * (0.52 + rnd() * 0.3), 30 + rnd() * 70, "255,236,214", 0.18 + rnd() * 0.2);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(255,220,190,${0.12 + rnd() * 0.18})`;
        g.beginPath();
        g.ellipse(rnd() * w, h * (0.34 + rnd() * 0.1), 50 + rnd() * 140, 4 + rnd() * 8, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  );

  const marble = mat({ color: "#efe5d3", roughness: 0.35, metalness: 0.05 });
  const gold = mat({ color: "#e8bb5e", metalness: 0.3, roughness: 0.32, emissive: "#7a5418", emissiveIntensity: 0.45 });
  const goldGlow = basic({ color: "#ffd27a", toneMapped: false });
  add(new CylinderGeometry(13.6, 12.6, 1.2, 40), marble, 0, -0.6, 0, { cast: false, land: true });
  add(new ConeGeometry(12.6, 14, 20), mat({ color: "#b08a50", roughness: 0.8, flatShading: true }), 0, -8.2, 0, { cast: false, land: true }).rotation.x = Math.PI;
  circle(0, 0, 12.9);
  [10, 5.2].forEach((r) => {
    const ring = add(new RingGeometry(r - 0.16, r + 0.16, 72), goldGlow, 0, 0.015, 0, { cast: false });
    ring.rotation.x = -Math.PI / 2;
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const l = add(new BoxGeometry(0.12, 0.02, 4.6), goldGlow, Math.cos(a) * 7.6, 0.02, Math.sin(a) * 7.6, { cast: false });
    l.rotation.y = -a + Math.PI / 2;
  }
  // a low gold balustrade round the edge, open toward the pad
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.sin(a) > 0.8) continue;
    add(new CylinderGeometry(0.12, 0.16, 0.9, 6), gold, Math.cos(a) * 13.2, 0.45, Math.sin(a) * 13.2);
  }
  // the sea of clouds below, and puffs round the plaza
  const cloud = cloudTexture("255,240,225", 70, 13);
  cloud.repeat.set(4, 4);
  P.own.push(cloud);
  const sea = add(new PlaneGeometry(400, 400), basic({ map: cloud, transparent: true, opacity: 0.95, depthWrite: false }), 0, -9, 0, { cast: false, land: true });
  sea.rotation.x = -Math.PI / 2;
  const under = add(new PlaneGeometry(400, 400), basic({ color: "#f2c9a0" }), 0, -12, 0, { cast: false, land: true });
  under.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 14; i++) {
    const a = i * 0.9;
    const r = 16 + (i % 4) * 6;
    sprite("#fff0de", 12 + (i % 3) * 6, Math.cos(a) * r, -4 - (i % 3) * 2, Math.sin(a) * r, 0.55);
  }
  // the city: gold spires on rocks of their own, far round the plaza
  const rnd = seeded(31);
  const rings = [];
  for (let i = 0; i < (small ? 9 : 15); i++) {
    const a = (i / (small ? 9 : 15)) * Math.PI * 2 + rnd() * 0.3;
    if (Math.sin(a) > 0.5) continue;
    const r = 24 + rnd() * 34;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 8;
    const h = 10 + rnd() * 30;
    const w = 0.8 + rnd() * 1.4;
    add(new CylinderGeometry(w * 0.6, w, h, 8), gold, x, h / 2 - 4, z, { cast: false });
    add(new ConeGeometry(w * 0.75, h * 0.25, 8), gold, x, h - 4 + h * 0.125, z, { cast: false });
    add(new ConeGeometry(w * 2.6, 5, 7), mat({ color: "#a07840", roughness: 0.9, flatShading: true }), x, -6.5, z, { cast: false }).rotation.x = Math.PI;
    if (rnd() > 0.45) {
      const t = add(new TorusGeometry(w * 2.2, 0.12, 6, 36), goldGlow, x, h * 0.7 - 4, z, { cast: false });
      rings.push({ m: t, s: 0.2 + rnd() * 0.4 });
    }
  }
  for (const [y, r] of [
    [7, 3.4],
    [9.5, 2.2],
  ]) {
    const t = add(new TorusGeometry(r, 0.08, 6, 48), goldGlow, 0, y, -7, { cast: false });
    rings.push({ m: t, s: 0.35 });
  }

  // the gem on its stand, inside a shield of light
  const G = { x: 0, z: -7 };
  add(new CylinderGeometry(0.7, 0.9, 0.3, 8), gold, G.x, 0.15, G.z);
  add(new CylinderGeometry(0.07, 0.1, 2.1, 6), gold, G.x, 1.3, G.z);
  const cradle = add(new TorusGeometry(0.34, 0.045, 6, 20), gold, G.x, 2.35, G.z);
  cradle.rotation.x = Math.PI / 2;
  block(G.x, G.z, 0.8);
  const shield = add(new SphereGeometry(0.8, 24, 16), glowMat(color, 0.28), G.x, 2.5, G.z, { cast: false });
  const gem = taken ? null : makeGem(glow, color, 0.26);
  if (gem) {
    gem.group.position.set(G.x, 2.5, G.z);
    group.add(gem.group);
  }
  // nine plates on the plaza: they light up in an order, and Riff stands on them in that order
  const plateEdge = mat({ color: "#e8bb5e", metalness: 0.3, roughness: 0.32, emissive: "#7a5418", emissiveIntensity: 0.4 });
  const PL = [];
  for (const z of [-3.2, 0.2, 3.6]) {
    for (const x of [-3.4, 0, 3.4]) {
      const m = mat({ color: "#f7efe0", roughness: 0.3, emissive: "#000000", emissiveIntensity: 1 });
      add(new CylinderGeometry(1, 1.04, 0.08, 6), m, x, 0.04, z, { cast: false });
      add(new CylinderGeometry(1.08, 1.08, 0.1, 6, 1, true), plateEdge, x, 0.05, z, { cast: false });
      PL.push({ x, z, m });
    }
  }
  const SEQ = [];
  while (SEQ.length < 5) {
    const j = Math.floor(Math.random() * 9);
    if (j !== SEQ[SEQ.length - 1]) SEQ.push(j);
  }
  const glowPlate = (j, c, i = 1) => {
    PL[j].m.emissive.set(c);
    PL[j].m.emissiveIntensity = i;
  };
  const clearPlates = () => PL.forEach((_, j) => glowPlate(j, "#000000"));
  let mstate = gem ? "idle" : "done"; // idle | wait | show | input | wrong | done
  let mt = 0;
  let shown = -1;
  let k = 0;
  let onPlate = -1;
  let still = 0;
  let lastStep = -1;
  let px = 0;
  let pz = 0;
  let free = 0;

  const place = {
    sky,
    fog: { color: "#efc49a", near: 30, far: 150 },
    light: { sky: "#fff0d6", ground: "#8a6a4a", sun: "#ffe0b0", fill: "#ffc8a0", hemi: 1.1, sunI: 2.3 },
    stars: false,
    flash: 0,
    taskText: P.gem.task,
    near(p) {
      if (Math.hypot(p.x - (P.AX + G.x), p.z - (P.AZ + G.z)) > 3) return null;
      if (!gem) return { title: "The stand", text: "Empty. The Mind gem is on your glove." };
      return mstate !== "done"
        ? {
            title: "The Mind gem",
            text: `Behind a shield of light. Walk onto the plates to watch them light up, then stand on each one in the same order (${k}/${SEQ.length}). A wrong plate starts it again.`,
          }
        : { title: "The Mind gem", text: "The shield is down. Take the gem." };
    },
    update(dt, t, camera, p) {
      const ev = [];
      const lx = p.x - P.AX;
      const lz = p.z - P.AZ;
      const speed = Math.hypot(lx - px, lz - pz) / (dt || 1);
      px = lx;
      pz = lz;
      const inGrid = Math.abs(lx) < 5.4 && lz > -5.2 && lz < 5.6;
      if (mstate === "idle" && inGrid) {
        mstate = "wait";
        mt = 0.8;
        ev.push({ type: "hint", text: "Watch the plates" });
      }
      if (mstate === "wait") {
        mt -= dt;
        if (mt <= 0) {
          mstate = "show";
          mt = 0;
          shown = -1;
        }
      }
      if (mstate === "show") {
        const STEP = 0.85;
        mt += dt;
        const i = Math.floor(mt / STEP);
        const f = (mt % STEP) / STEP;
        clearPlates();
        if (i < SEQ.length) {
          if (i !== shown) {
            shown = i;
            ev.push({ type: "tone", n: i });
          }
          if (f < 0.75) glowPlate(SEQ[i], color, 0.25 + 1.5 * Math.sin((f / 0.75) * Math.PI));
        } else {
          mstate = "input";
          k = 0;
          lastStep = -1;
          onPlate = -1;
          still = 0;
          ev.push({ type: "hint", text: "Your turn" });
        }
      }
      if (mstate === "input") {
        // the plate Riff stands still on (walking across one does not count)
        let j = -1;
        PL.forEach((pl, n) => {
          if (Math.hypot(lx - pl.x, lz - pl.z) < 0.95) j = n;
        });
        if (j !== onPlate) {
          onPlate = j;
          still = 0;
        } else if (j >= 0 && speed < 1) still += dt;
        if (j >= 0 && still >= 0.25 && j !== lastStep) {
          lastStep = j;
          if (j === SEQ[k]) {
            k++;
            glowPlate(j, "#ffd27a", 0.8);
            ev.push({ type: "rune", what: "Plate", n: k, of: SEQ.length });
            if (k === SEQ.length) {
              mstate = "done";
              clearPlates();
              ev.push({ type: "free", id: P.id });
            }
          } else {
            mstate = "wrong";
            mt = 1.3;
            PL.forEach((_, n) => glowPlate(n, "#ff3a3a", 0.8));
            ev.push({ type: "wrong", text: "Wrong plate. Watch again" });
          }
        }
      }
      if (mstate === "wrong") {
        mt -= dt;
        if (mt <= 0) {
          clearPlates();
          mstate = "wait";
          mt = 0.5;
        }
      }
      if (mstate === "done" && gem) free = Math.min(1, free + dt * 1.2);
      shield.material.opacity = 0.28 * (1 - free) + Math.sin(t * 3) * 0.04 * (1 - free);
      shield.visible = free < 1;
      if (gem && gem.group.parent === group) {
        gem.group.position.y = 2.5 + free * Math.sin(t * 2) * 0.12;
        gem.spin(t);
        if (free >= 1 && Math.hypot(p.x - (P.AX + G.x), p.z - (P.AZ + G.z)) < 3.2) ev.push({ type: "gem", id: P.id, mesh: gem.group, gem });
      }
      rings.forEach((r, i) => {
        r.m.rotation.x = Math.PI / 2 + Math.sin(t * r.s + i) * 0.4;
        r.m.rotation.y = t * r.s;
      });
      cloud.offset.x = t * 0.004;
      return ev;
    },
    gemObj: gem,
  };
  // for a test in development: the order, and where the plates are (in the world)
  if (import.meta.env.DEV) place.debug = { seq: SEQ, plates: PL.map((pl) => ({ x: P.AX + pl.x, z: P.AZ + pl.z })) };
  return place;
}

/* =====================================================================
   TIME — The Clockwork Grove
   ===================================================================== */
function clockworkGrove(P, taken) {
  const { add, mat, basic, glowMat, sprite, block, circle, group } = P;
  const { glow, small } = P.ctx;
  const color = P.gem.color;
  const sky = skyTexture(
    [
      [0, "#010605"],
      [0.32, "#031a16"],
      [0.45, "#0a3a30"],
      [0.5, "#2a8a6a"],
      [0.53, "#0c2e26"],
      [1, "#010504"],
    ],
    (g, w, h) => {
      const rnd = seeded(41);
      aurora(g, w, h, rnd, ["60,255,170", "40,200,255"]);
      for (let i = 0; i < 400; i++) {
        g.fillStyle = `rgba(210,255,235,${0.25 + rnd() * 0.5})`;
        g.fillRect(rnd() * w, rnd() * h * 0.46, 1.3, 1.3);
      }
      // the clock-face moon
      const cx = w * 0.75;
      const cy = h * 0.41;
      haze(g, cx, cy, 140, "120,255,200", 0.3);
      disc(g, cx, cy, 44, "rgba(215,255,232,0.96)");
      g.strokeStyle = "rgba(20,80,60,0.85)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, 38, 0, Math.PI * 2);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.lineWidth = i % 3 ? 1.5 : 3;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
        g.lineTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
        g.stroke();
      }
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + 14, cy - 18);
      g.moveTo(cx, cy);
      g.lineTo(cx - 4, cy + 28);
      g.stroke();
    }
  );

  const moss = mat({ color: "#1e3c2b", roughness: 1, flatShading: true });
  add(new CylinderGeometry(14.2, 12, 1.4, 26), moss, 0, -0.7, 0, { cast: false, land: true });
  add(new ConeGeometry(12, 16, 13), mat({ color: "#16241c", roughness: 1, flatShading: true }), 0, -9.4, 0, { cast: false, land: true }).rotation.x = Math.PI;
  circle(0, 0, 13.4);
  // grass and glowing flowers
  const o3 = new Object3D();
  const tufts = new InstancedMesh(new ConeGeometry(0.08, 0.45, 4), mat({ color: "#2f6a44", roughness: 1 }), small ? 140 : 300);
  const rnd = seeded(5);
  for (let i = 0; i < tufts.count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 13.5;
    o3.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
    o3.rotation.set((rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.4);
    o3.scale.setScalar(0.6 + rnd() * 0.8);
    o3.updateMatrix();
    tufts.setMatrixAt(i, o3.matrix);
  }
  group.add(tufts);
  P.dust.push(tufts);
  const blooms = new InstancedMesh(new IcosahedronGeometry(0.09, 0), basic({ color: "#7affd0", toneMapped: false }), 40);
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 2 + rnd() * 11;
    o3.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r);
    o3.scale.setScalar(1);
    o3.updateMatrix();
    blooms.setMatrixAt(i, o3.matrix);
  }
  group.add(blooms);
  P.dust.push(blooms);
  // a ring of old trees
  const bark = mat({ color: "#2a1d14", roughness: 1, flatShading: true });
  const leaves = mat({ color: "#1d4a33", emissive: "#0a3a28", emissiveIntensity: 0.45, roughness: 0.9, flatShading: true });
  const nT = small ? 10 : 16;
  for (let i = 0; i < nT; i++) {
    const a = (i / nT) * Math.PI * 2 + 0.2;
    if (Math.sin(a) > 0.78) continue;
    const r = 15.5 + (i % 3) * 1.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = 3 + (i % 4) * 0.8;
    add(new CylinderGeometry(0.28, 0.45, h, 6), bark, x, h / 2 - 0.2, z);
    for (let k = 0; k < 3; k++) add(new IcosahedronGeometry(2.1 - k * 0.45, 0), leaves, x + (k - 1) * 0.3, h + k * 1.3, z);
  }
  // gears turning in the sky
  const brass = mat({ color: "#b98a3e", metalness: 0.85, roughness: 0.35, emissive: "#2a5a30", emissiveIntensity: 0.25 });
  const gear = (r, teeth, x, y, z) => {
    const g = new Group();
    g.position.set(x, y, z);
    const rim = new Mesh(new TorusGeometry(r, 0.24, 6, 40), brass);
    g.add(rim);
    const tooth = new BoxGeometry(0.42, 0.5, 0.36);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const m = new Mesh(tooth, brass);
      m.position.set(Math.cos(a) * (r + 0.32), Math.sin(a) * (r + 0.32), 0);
      m.rotation.z = a;
      g.add(m);
    }
    for (let i = 0; i < 3; i++) {
      const s = new Mesh(new BoxGeometry(r * 2, 0.16, 0.16), brass);
      s.rotation.z = (i / 3) * Math.PI;
      g.add(s);
    }
    group.add(g);
    P.dust.push(g);
    return g;
  };
  const gears = [gear(3.2, 18, -8, 8, -15), gear(2.1, 12, -3.4, 10.6, -16), gear(4.4, 24, 7, 9, -18)];
  gears[0].rotation.y = 0.4;
  gears[2].rotation.y = -0.5;
  // the clock on the ground, round which the gem runs
  const C = { x: 0, z: -2.6, r: 6 };
  const face = add(new RingGeometry(C.r - 0.15, C.r + 0.15, 96), glowMat(color, 0.55), C.x, 0.03, C.z, { cast: false });
  face.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const t = add(new BoxGeometry(0.12, 0.02, i % 3 ? 0.6 : 1.1), glowMat(color, 0.7), C.x + Math.cos(a) * (C.r - 0.9), 0.03, C.z + Math.sin(a) * (C.r - 0.9), { cast: false });
    t.rotation.y = -a + Math.PI / 2;
  }
  const hand = add(new BoxGeometry(0.16, 0.03, C.r - 1.4), glowMat(color, 0.5), C.x, 0.04, C.z, { cast: false });
  const flies = P.motes({ n: small ? 90 : 170, color: "#8affc4", size: 0.2, box: [30, 6, 30], y0: 0.3, opacity: 0.9 });
  const flyBase = flies.pos.slice();

  const gem = taken ? null : makeGem(glow, color, 0.28);
  if (gem) group.add(gem.group);
  // echoes of where it was a moment ago
  const echoes = gem ? [0.15, 0.3, 0.45, 0.6].map((k) => ({ k, s: sprite(color, 1.6 - k, 0, 1, 0, 0.5 - k * 0.6) })) : [];
  let ang = Math.PI / 2;
  let dir = 1;
  let flip = 4;
  // three hourglasses: each one turned slows time for a while; the gem outruns Riff otherwise
  const RUN = 9;
  const glass = mat({ color: "#c8fff0", transparent: true, opacity: 0.32, roughness: 0.08, side: DoubleSide });
  const sandMat = basic({ color: "#6dffb8", toneMapped: false });
  const bulb = new LatheGeometry(
    [
      [0.02, -0.9],
      [0.42, -0.78],
      [0.46, -0.45],
      [0.1, -0.06],
      [0.1, 0.06],
      [0.46, 0.45],
      [0.42, 0.78],
      [0.02, 0.9],
    ].map(([r, y]) => new Vector2(r, y)),
    20
  );
  P.own.push(bulb);
  const glasses = [
    { x: -10, z: -0.5 },
    { x: 10, z: -0.5 },
    { x: 0, z: -11.6 },
  ].map((h) => {
    add(new CylinderGeometry(0.75, 0.9, 0.3, 8), mat({ color: "#2a3a30", roughness: 0.9, flatShading: true }), h.x, 0.15, h.z);
    const g = new Group();
    g.position.set(h.x, 1.35, h.z);
    group.add(g);
    P.dust.push(g);
    for (const y of [-0.98, 0.98]) {
      const cap = new Mesh(new CylinderGeometry(0.58, 0.58, 0.14, 8), brass);
      cap.position.y = y;
      cap.castShadow = true;
      g.add(cap);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const post = new Mesh(new CylinderGeometry(0.05, 0.05, 1.9, 5), brass);
      post.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      g.add(post);
    }
    g.add(new Mesh(bulb, glass));
    const top = new Mesh(new ConeGeometry(0.36, 0.5, 14), sandMat);
    top.rotation.x = Math.PI;
    top.position.y = 0.36;
    const bottom = new Mesh(new ConeGeometry(0.38, 0.42, 14), sandMat);
    bottom.position.y = -0.62;
    g.add(top, bottom);
    block(h.x, h.z, 0.75);
    const halo = sprite(color, 3.2, h.x, 2.8, h.z, 0);
    return { ...h, g, top, bottom, halo, left: 0, turn: 0 };
  });
  const SLOW = [1, 0.55, 0.3, 0.12];
  let slipped = 0;

  const place = {
    sky,
    fog: { color: "#062019", near: 24, far: 100 },
    light: { sky: "#a8ffd8", ground: "#062019", sun: "#d0ffe6", fill: "#40c090", hemi: 0.95, sunI: 1.8 },
    stars: true,
    flash: 0,
    taskText: P.gem.task,
    near(p) {
      if (!gem || gem.group.parent !== group) return null;
      if (Math.hypot(p.x - (P.AX + C.x), p.z - (P.AZ + C.z)) > C.r + 2.5) return null;
      const on = glasses.filter((h) => h.left > 0).length;
      return {
        title: "The Time gem",
        text: `At full speed it slips through your hands. Turn at least two of the hourglasses round the grove to slow time (${on}/3 turning), then catch it before they run out.`,
      };
    },
    update(dt, t, camera, p) {
      const ev = [];
      if (gem && gem.group.parent === group) {
        const gx = P.AX + C.x + Math.cos(ang) * C.r;
        const gz = P.AZ + C.z + Math.sin(ang) * C.r;
        const d = Math.hypot(p.x - gx, p.z - gz);
        // the hourglasses: turn one by walking up to it; each runs for a while, then turns back
        for (const h of glasses) {
          if (h.left <= 0 && Math.hypot(p.x - (P.AX + h.x), p.z - (P.AZ + h.z)) < 2.4) {
            h.left = RUN;
            ev.push({ type: "rune", what: "Hourglass", n: glasses.filter((x) => x.left > 0).length, of: 3 });
          } else if (h.left > 0) {
            h.left = Math.max(0, h.left - dt);
            if (!h.left) ev.push({ type: "out", text: "An hourglass ran out" });
          }
        }
        const turning = glasses.filter((h) => h.left > 0).length;
        const slow = SLOW[turning];
        flip -= dt;
        if (flip < 0) {
          dir = -dir;
          flip = 3 + Math.random() * 3;
        }
        ang += dir * 1.45 * slow * dt;
        gem.group.position.set(C.x + Math.cos(ang) * C.r, 1 + Math.sin(t * 3) * 0.15, C.z + Math.sin(ang) * C.r);
        gem.spin(t);
        echoes.forEach(({ k, s }) => s.position.set(C.x + Math.cos(ang - dir * k * 0.9) * C.r, 1, C.z + Math.sin(ang - dir * k * 0.9) * C.r));
        hand.rotation.y = -ang;
        hand.position.set(C.x + Math.cos(ang) * (C.r - 1.4) * 0.5, 0.04, C.z + Math.sin(ang) * (C.r - 1.4) * 0.5);
        slipped = Math.max(0, slipped - dt);
        if (d < 1.25 && p.y < 2.4) {
          if (turning >= 2) {
            ev.push({ type: "gem", id: P.id, mesh: gem.group, gem });
            echoes.forEach(({ s }) => (s.visible = false));
          } else if (!slipped) {
            // too fast: it slips through time, and through Riff's hands
            slipped = 1.5;
            dir = -dir;
            ev.push({ type: "wrong", text: "It slipped through time. Slow it down first" });
          }
        }
      }
      for (const h of glasses) {
        // turned over while it runs; its sand runs down
        const want = h.left > 0 ? Math.PI : 0;
        h.turn += (want - h.turn) * (1 - Math.exp(-dt * 6));
        h.g.rotation.z = h.turn;
        const k = h.left / RUN;
        // at rest the sand lies in the lower bulb; turned, it runs from one bulb to the other
        h.top.scale.set(1, h.left > 0 ? Math.max(0.05, 1 - k) : 0.05, 1);
        h.bottom.scale.set(1, h.left > 0 ? Math.max(0.05, k) : 1, 1);
        h.halo.material.opacity = h.left > 0 ? 0.55 + Math.sin(t * 6) * 0.15 : 0;
      }
      gears[0].rotation.z = t * 0.3;
      gears[1].rotation.z = -t * 0.46 + 0.1;
      gears[2].rotation.z = -t * 0.22;
      const { pos, attr } = flies;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] = flyBase[i] + Math.sin(t * 0.5 + i) * 0.8;
        pos[i + 1] = flyBase[i + 1] + Math.sin(t * 0.8 + i * 0.3) * 0.5;
        pos[i + 2] = flyBase[i + 2] + Math.cos(t * 0.4 + i) * 0.8;
      }
      attr.needsUpdate = true;
      return ev;
    },
    gemObj: gem,
  };
  return place;
}

/* =====================================================================
   SOUL — The Peak of Mist
   ===================================================================== */
function peakOfMist(P, taken) {
  const { add, mat, basic, sprite, circle, block, group } = P;
  const { glow, small } = P.ctx;
  const color = P.gem.color;
  const sky = skyTexture(
    [
      [0, "#020306"],
      [0.3, "#0a0f18"],
      [0.45, "#1e2836"],
      [0.5, "#4a5666"],
      [0.53, "#1a222c"],
      [1, "#05070a"],
    ],
    (g, w, h) => {
      const cx = w * 0.75;
      const cy = h * 0.4;
      haze(g, cx, cy, 120, "255,160,80", 0.45);
      haze(g, cx, cy, 46, "255,220,170", 0.9);
      disc(g, cx, cy, 28, "#050506");
      const rnd = seeded(53);
      for (let i = 0; i < 50; i++) {
        g.fillStyle = `rgba(${40 + rnd() * 30},${48 + rnd() * 30},${60 + rnd() * 30},${0.25 + rnd() * 0.35})`;
        g.beginPath();
        g.ellipse(rnd() * w, h * (0.28 + rnd() * 0.2), 80 + rnd() * 200, 6 + rnd() * 12, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  );
  const rock = mat({ color: "#2b2d35", roughness: 1, flatShading: true });
  const rockDark = mat({ color: "#17181e", roughness: 1, flatShading: true });
  add(new CylinderGeometry(11.6, 14, 2.6, 15), rock, 0, -1.3, 0, { cast: false, land: true });
  add(new ConeGeometry(14, 46, 13), rockDark, 0, -25.6, 0, { cast: false, land: true }).rotation.x = Math.PI;
  circle(0, 0.4, 10.4);
  // jagged rocks round the rim (not on the cliff's side, where the Ferryman waits)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.1;
    if (Math.sin(a) < -0.55 || Math.sin(a) > 0.82) continue;
    const r = 11.5 + (i % 3) * 0.5;
    const m = add(new DodecahedronGeometry(1.1 + (i % 3) * 0.5, 0), rockDark, Math.cos(a) * r, 0.8 + (i % 2), Math.sin(a) * r);
    m.scale.set(1, 1.8 + (i % 4) * 0.4, 1);
    m.rotation.set(i, i * 2, 0.2);
  }
  // standing stones in a broken ring
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35;
    if (Math.sin(a) < -0.6 || Math.sin(a) > 0.8) continue;
    const x = Math.cos(a) * 8.6;
    const z = Math.sin(a) * 8.6;
    const h = 3.6 + (i % 3) * 1.1;
    const s = add(new BoxGeometry(1, h, 0.55), rock, x, h / 2 - 0.1, z);
    s.rotation.set(0, -a + Math.PI / 2, ((i % 3) - 1) * 0.08);
    block(x, z, 0.65);
  }
  // mist: layers below the edge, and drifting wisps above the ground
  const mistTex = cloudTexture("190,200,215", 80, 29);
  P.own.push(mistTex);
  const layers = [-2, -5, -9].map((y, i) => {
    const t = mistTex.clone();
    t.needsUpdate = true;
    t.repeat.set(3 + i, 3 + i);
    P.own.push(t);
    const m = add(new PlaneGeometry(260, 260), basic({ map: t, transparent: true, opacity: 0.6 - i * 0.12, depthWrite: false, color: "#aab4c4" }), 0, y, -10, { cast: false, land: true });
    m.rotation.x = -Math.PI / 2;
    return { t, s: 0.004 + i * 0.002 };
  });
  const wisps = Array.from({ length: small ? 6 : 10 }, (_, i) => sprite("#8a96a8", 7 + (i % 3) * 3, (i - 5) * 3, 0.8 + (i % 3) * 0.6, -4 + (i % 4) * 3, 0.16));

  // the Ferryman, at the cliff's edge
  const F = { x: 0, z: -8.4 };
  const ferryman = hoodedFigure({ glow, hold: "lantern", robe: "#1e2229", trim: "#9aa6b8", eyes: "#ff9a3a", tattered: true });
  ferryman.group.position.set(F.x, 0, F.z);
  group.add(ferryman.group);
  P.dust.push(ferryman.group);
  block(F.x, F.z, 0.9);
  const fGlow = sprite("#ff9a3a", 7, F.x + 0.8, 1.6, F.z + 0.5, 0.18);

  // the gem, down in the mist until it is paid for
  const gem = taken ? null : makeGem(glow, color, 0.32);
  if (gem) {
    gem.group.position.set(0, -12, -13.5);
    group.add(gem.group);
  }
  let rise = -1; // −1: not yet paid; 0 → 1 rising
  let met = false;
  const at = new Vector3();

  const place = {
    sky,
    fog: { color: "#1c232e", near: 12, far: 72 },
    light: { sky: "#9aa8c0", ground: "#0a0c10", sun: "#c8d4ff", fill: "#ff9a50", hemi: 0.75, sunI: 1.4 },
    stars: true,
    flash: 0,
    taskText: P.gem.task,
    /** where the Ferryman's face is, in the world (for the camera in a talk) */
    speaker: () => at.set(P.AX + F.x, 2.3, P.AZ + F.z),
    near(p) {
      if (Math.hypot(p.x - (P.AX + F.x), p.z - (P.AZ + F.z)) > 4.2) return null;
      return { title: "The Ferryman", text: "He keeps the Soul gem, down in the mist.", actionLabel: "Talk to him", action: "talk", talk: "ferryman" };
    },
    /** the eye is given: the gem comes up out of the mist */
    sacrifice() {
      if (gem && rise < 0) rise = 0;
    },
    update(dt, t, camera, p) {
      const ev = [];
      ferryman.update(t);
      // he turns to whoever comes close
      ferryman.group.rotation.y = Math.atan2(p.x - (P.AX + F.x), p.z - (P.AZ + F.z)) * 0.6;
      fGlow.material.opacity = 0.16 + Math.sin(t * 3) * 0.04;
      if (!met && Math.hypot(p.x - (P.AX + F.x), p.z - (P.AZ + F.z)) < 3.8) {
        met = true;
        if (gem) ev.push({ type: "talk", id: "ferryman" });
      }
      if (gem && gem.group.parent === group) {
        gem.spin(t);
        if (rise >= 0 && rise < 1) {
          rise = Math.min(1, rise + dt / 2.6);
          const e = 1 - (1 - rise) ** 3;
          gem.group.position.set(0, -12 + e * 14.6, -13.5 + e * 2.4);
          if (rise >= 1) ev.push({ type: "gem", id: P.id, mesh: gem.group, gem });
        }
      }
      layers.forEach((l, i) => {
        l.t.offset.x = t * l.s;
        l.t.offset.y = t * l.s * (i % 2 ? -0.6 : 0.4);
      });
      wisps.forEach((w, i) => {
        w.position.x = ((i - 5) * 3 + t * (0.3 + (i % 3) * 0.15) + 18) % 36 - 18;
      });
      return ev;
    },
    gemObj: gem,
    extraDispose: () => ferryman.dispose(),
  };
  return place;
}

const BUILDERS = { power: drownedTemple, space: frozenMoon, reality: crimsonWastes, mind: goldenCity, time: clockworkGrove, soul: peakOfMist };

/**
 * Build the place where gem `id` waits. `taken`: that gem is already on the glove (the place is
 * built without it). ctx: { scene, mats, bifrost, glow, small }.
 */
export function buildPlace(id, ctx, taken) {
  const P = shell(ctx, id);
  const spec = BUILDERS[id](P, taken);
  // the Bifrost pad, and the place's name beside it
  const padGroup = ctx.bifrost.pad(0, PAD_Z, { mats: ctx.mats, block: P.block, parent: P.group });
  P.keep.add(padGroup);
  const signTex = labelTexture(`${P.gem.name.toUpperCase()} GEM`, P.gem.place, 768, 220);
  P.own.push(signTex);
  const sign = textPlane(signTex, 2.8, 0.8);
  sign.material.fog = false;
  P.own.push(sign.material);
  sign.position.set(3.8, 1.7, PAD_Z + 0.6);
  sign.rotation.y = -0.5;
  P.group.add(sign);
  P.dust.push(sign);
  P.circle(0, PAD_Z, 3.9);
  P.sky = spec.sky;
  P.own.push(spec.sky);

  return {
    ...spec,
    id,
    gem: P.gem,
    name: P.gem.place,
    x: P.AX,
    z: P.AZ,
    pad: { x: P.AX, z: P.AZ + PAD_Z },
    solids: P.solids,
    /** what a snap here turns to dust (the land, the water and the far sky stay) */
    dust: P.dust.filter((o) => !P.keep.has(o)),
    group: P.group,
    clamp: (p) => clampTo(P.walk, p),
    dispose() {
      ctx.bifrost.unpad(padGroup);
      P.group.removeFromParent();
      P.group.traverse((o) => o.geometry?.dispose());
      P.own.forEach((m) => m.dispose());
      // the gem, unless it has gone to the glove
      if (spec.gemObj && spec.gemObj.group.parent === P.group) spec.gemObj.dispose();
      spec.extra?.forEach((g) => g.dispose());
      spec.extraDispose?.();
    },
  };
}
