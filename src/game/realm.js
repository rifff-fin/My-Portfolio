import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
} from "three";
import { labelTexture, textPlane } from "./kit";
import { GEM, SETTINGS } from "./gems";
import { hoodedFigure } from "./figures";

/**
 * The other dimension, reached by the Bifrost: a floating island in a nebula, far from the
 * path (its own sky and fog come from scenery.js). Crystals on its rim, rocks orbiting it, a
 * ringed planet overhead, the Bifrost pad — and on a pedestal, the Gauntlet: a gold glove with
 * six empty settings, and the Keeper beside it, who knows where the gems went.
 */
export const REALM = { x: 0, z: 400, r: 12.5 };
const SOCKET = "#2a2116";

const paint = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};

// the realm's sky: deep violet, clouds of nebula, a lot of stars
export function nebulaTexture() {
  return paint(1024, 512, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "#05030c");
    v.addColorStop(0.45, "#140a2a");
    v.addColorStop(0.52, "#1f0f35");
    v.addColorStop(1, "#06040d");
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    let seed = 21;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const clouds = [
      [0.72, 0.42, "120, 60, 255"],
      [0.8, 0.3, "255, 70, 170"],
      [0.62, 0.5, "40, 200, 230"],
      [0.25, 0.38, "150, 60, 255"],
      [0.4, 0.3, "40, 160, 255"],
    ];
    for (const [cx, cy, rgb] of clouds) {
      for (let i = 0; i < 9; i++) {
        const x = (cx + (rnd() - 0.5) * 0.16) * w;
        const y = (cy + (rnd() - 0.5) * 0.14) * h;
        const r = 40 + rnd() * 110;
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, `rgba(${rgb}, ${0.1 + rnd() * 0.12})`);
        grd.addColorStop(1, `rgba(${rgb}, 0)`);
        g.fillStyle = grd;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  });
}

/** The Gauntlet: wrist at the origin, the fingers up +y, the back of the hand toward +z. */
export function gauntletModel() {
  const gold = new MeshStandardMaterial({ color: "#e7b54a", metalness: 0.7, roughness: 0.3, emissive: "#8a5a14", emissiveIntensity: 0.9 });
  const dark = new MeshStandardMaterial({ color: "#a87a2a", metalness: 0.7, roughness: 0.4, emissive: "#4a2e08", emissiveIntensity: 0.7 });
  const g = new Group();
  const part = (geo, mat, x, y, z, rx = 0, rz = 0) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  part(new CylinderGeometry(0.15, 0.13, 0.22, 14), gold, 0, 0.03, 0);
  part(new CylinderGeometry(0.16, 0.16, 0.04, 14), dark, 0, 0.15, 0);
  part(new BoxGeometry(0.28, 0.22, 0.12), gold, 0, 0.27, 0);
  // four fingers, curled into a fist, and the thumb across
  [-0.1, -0.034, 0.034, 0.1].forEach((x, i) => {
    part(new BoxGeometry(0.06, 0.1, 0.09), gold, x, 0.42 - Math.abs(i - 1.5) * 0.01, 0.01, -0.5);
    part(new BoxGeometry(0.058, 0.07, 0.08), dark, x, 0.46, -0.06, -1.6);
  });
  part(new BoxGeometry(0.07, 0.15, 0.08), gold, 0.16, 0.3, -0.04, 0, -0.6);
  // the settings: one on each knuckle, the thumb, the big one on the back of the hand (empty
  // until a gem is brought home)
  const gems = [];
  const gem = (x, y, z, r) => {
    const m = new Mesh(new SphereGeometry(r, 12, 10), new MeshBasicMaterial({ color: SOCKET, toneMapped: false }));
    m.position.set(x, y, z);
    g.add(m);
    gems.push(m);
  };
  [-0.1, -0.034, 0.034, 0.1].forEach((x, i) => gem(x, 0.44, 0.07, i === 3 ? 0.034 : 0.032));
  gem(0.17, 0.33, 0.03, 0.032);
  gem(0, 0.27, 0.08, 0.062);
  return {
    group: g,
    gems,
    mats: [gold, dark, ...gems.map((m) => m.material)],
    /** set gem `id` in its place (or take it out) */
    set(id, on = true) {
      const i = SETTINGS.indexOf(id);
      if (i >= 0) gems[i].material.color.set(on ? GEM[id].color : SOCKET);
    },
  };
}

export function buildRealm({ scene, mats, block, bifrost, small, glow }) {
  const { x: RX, z: RZ } = REALM;
  const group = new Group();
  scene.add(group);
  const disposables = [];
  const dust = []; // what a snap here turns to dust
  const mesh = (geo, mat, x, y, z, { cast = true, dusty = true } = {}) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    disposables.push(geo);
    if (dusty) dust.push(m);
    return m;
  };

  /* ---------- the island ---------- */
  const rock = new MeshStandardMaterial({ color: "#2b2238", roughness: 1, flatShading: true });
  const rockDark = new MeshStandardMaterial({ color: "#191326", roughness: 1, flatShading: true });
  disposables.push(rock, rockDark);
  mesh(new CylinderGeometry(15, 12, 2.4, 11), rock, RX, -1.2, RZ, { cast: false, dusty: false });
  const under = mesh(new ConeGeometry(12, 18, 11), rockDark, RX, -11.4, RZ, { cast: false, dusty: false });
  under.rotation.x = Math.PI;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const m = mesh(new DodecahedronGeometry(1.2 + (i % 3) * 0.5, 0), rockDark, RX + Math.cos(a) * 9, -5 - (i % 4) * 2.4, RZ + Math.sin(a) * 9, { cast: false });
    m.rotation.set(i, i * 2, 0);
  }

  // a faint circle of runes on the floor, the Bifrost's own
  const floorRunes = new Mesh(
    new PlaneGeometry(24, 24),
    new MeshBasicMaterial({ map: bifrost.runes, color: "#9d7bff", transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  floorRunes.rotation.x = -Math.PI / 2;
  floorRunes.position.set(RX, 0.02, RZ - 1);
  group.add(floorRunes);
  disposables.push(floorRunes.geometry, floorRunes.material);

  /* ---------- crystals round the rim, glowing ---------- */
  const crystalMats = ["#3fe0d0", "#a56bff", "#ff6bd5"].map(
    (c) => new MeshStandardMaterial({ color: "#1a1030", emissive: new Color(c), emissiveIntensity: 1.3, roughness: 0.3, flatShading: true })
  );
  disposables.push(...crystalMats);
  const crystals = [];
  const crystalGeo = new OctahedronGeometry(1, 0);
  disposables.push(crystalGeo);
  for (let i = 0; i < (small ? 12 : 18); i++) {
    const a = (i / (small ? 12 : 18)) * Math.PI * 2 + (i % 2) * 0.12;
    if (Math.sin(a) > 0.92) continue; // keep the side toward the pad (+z) open
    const r = 13.4 + (i % 3) * 0.4;
    const h = 1.4 + ((i * 7) % 5) * 0.45;
    const m = new Mesh(crystalGeo, crystalMats[i % 3]);
    m.scale.set(0.45, h, 0.45);
    m.position.set(RX + Math.cos(a) * r, h * 0.55, RZ + Math.sin(a) * r);
    m.rotation.set((i % 3) * 0.15, i, ((i % 5) - 2) * 0.12);
    m.castShadow = true;
    group.add(m);
    dust.push(m);
    crystals.push(m);
    block(m.position.x, m.position.z, 0.5);
  }

  /* ---------- rocks orbiting the island ---------- */
  const orbiters = [];
  for (let i = 0; i < 8; i++) {
    const m = mesh(new DodecahedronGeometry(0.7 + (i % 3) * 0.45, 0), rock, 0, 0, 0);
    orbiters.push({ m, r: 19 + (i % 4) * 2.4, y: 1.5 + (i % 5) * 1.6, a: (i / 8) * Math.PI * 2, s: 0.05 + (i % 3) * 0.03 });
  }

  /* ---------- a ringed planet and a moon, overhead (not of the island: no snap) ---------- */
  const planetTex = paint(512, 256, (g, w, h) => {
    const bands = ["#3b1d6e", "#5a2a8a", "#8a4ab0", "#ff8a5a", "#5a2a8a", "#2a1450", "#7a3aa0", "#c9609a"];
    bands.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, (i / bands.length) * h, w, h / bands.length + 1);
    });
    g.globalAlpha = 0.25;
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#000000";
      g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 120, 2 + Math.random() * 4);
    }
  });
  const ringTex = paint(512, 16, (g, w) => {
    for (let x = 0; x < w; x++) {
      g.fillStyle = `rgba(255, ${190 + (x % 40)}, ${170 + (x % 60)}, ${0.15 + Math.abs(Math.sin(x * 0.07)) * 0.5})`;
      g.fillRect(x, 0, 1, 16);
    }
  });
  disposables.push(planetTex, ringTex);
  const planet = mesh(new SphereGeometry(28, 40, 20), new MeshBasicMaterial({ map: planetTex, fog: false }), RX - 95, 52, RZ - 190, { cast: false, dusty: false });
  planet.rotation.z = 0.35;
  const ring = mesh(new RingGeometry(36, 56, 96), new MeshBasicMaterial({ map: ringTex, transparent: true, side: DoubleSide, fog: false, depthWrite: false }), RX - 95, 52, RZ - 190, { cast: false, dusty: false });
  ring.rotation.set(-1.25, 0.25, 0);
  const moon = mesh(new SphereGeometry(6, 24, 12), new MeshBasicMaterial({ color: "#cfc4ff", fog: false }), RX + 80, 70, RZ - 150, { cast: false, dusty: false });
  disposables.push(planet.material, ring.material, moon.material);

  /* ---------- the pedestal and the Gauntlet ---------- */
  const PED = { x: RX, z: RZ - 5 };
  mesh(new CylinderGeometry(1.35, 1.55, 0.35, 8), mats.stone, PED.x, 0.175, PED.z);
  mesh(new CylinderGeometry(0.55, 0.72, 1.2, 8), mats.stone, PED.x, 0.95, PED.z);
  mesh(new CylinderGeometry(0.95, 0.8, 0.18, 8), mats.gold, PED.x, 1.64, PED.z);
  block(PED.x, PED.z, 1.15);
  const halo = new Mesh(
    new PlaneGeometry(3.4, 3.4),
    new MeshBasicMaterial({
      map: paint(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, "rgba(255, 200, 120, 0.9)");
        r.addColorStop(0.4, "rgba(255, 140, 60, 0.25)");
        r.addColorStop(1, "rgba(255, 120, 40, 0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
      }),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  halo.position.set(PED.x, 2.75, PED.z - 0.3);
  group.add(halo);
  disposables.push(halo.geometry, halo.material.map, halo.material);
  const gauntlet = gauntletModel();
  gauntlet.group.scale.setScalar(2.4);
  gauntlet.group.position.set(PED.x, 2.0, PED.z);
  scene.add(gauntlet.group);

  /* ---------- the Keeper, beside the pedestal ---------- */
  const KEEP = { x: RX + 4.6, z: RZ - 3.2 };
  const keeper = hoodedFigure({ glow, hold: "staff" });
  keeper.group.position.set(KEEP.x, 0, KEEP.z);
  keeper.group.rotation.y = -0.95;
  group.add(keeper.group);
  dust.push(keeper.group);
  block(KEEP.x, KEEP.z, 0.9);

  /* ---------- the sign, and the Bifrost ---------- */
  const sign = textPlane(labelTexture("ANOTHER DIMENSION", "The Other Realm", 1024, 300), 5.2, 1.52);
  sign.position.set(RX, 4.6, RZ - 10.5);
  group.add(sign);
  dust.push(sign);
  const PAD = { x: RX, z: RZ + 6 };
  bifrost.pad(PAD.x, PAD.z, { mats, block, parent: group });
  const padSign = textPlane(labelTexture("BIFROST", "To the gems, or home", 768, 220), 2.6, 0.74);
  padSign.position.set(PAD.x + 3.6, 1.6, PAD.z + 0.6);
  padSign.rotation.y = -0.5;
  group.add(padSign);

  return {
    group,
    x: RX,
    z: RZ,
    r: REALM.r,
    pad: PAD,
    pedestal: PED,
    keeper: KEEP,
    gauntlet,
    /** what a snap in this realm turns to dust */
    dust,
    inside(p) {
      return Math.hypot(p.x - RX, p.z - RZ) < 60;
    },
    update(t, camera, worn, riffAt) {
      keeper.update(t);
      if (riffAt) {
        // the Keeper turns toward Riff when he is near
        const want = Math.hypot(riffAt.x - KEEP.x, riffAt.z - KEEP.z) < 7 ? Math.atan2(riffAt.x - KEEP.x, riffAt.z - KEEP.z) : -0.95;
        let d = want - keeper.group.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        keeper.group.rotation.y += d * 0.06;
      }
      for (const o of orbiters) {
        const a = o.a + t * o.s;
        o.m.position.set(RX + Math.cos(a) * o.r, o.y + Math.sin(t * 0.6 + o.a) * 0.6, RZ + Math.sin(a) * o.r);
        o.m.rotation.y = t * 0.3 + o.a;
      }
      crystalMats.forEach((m, i) => (m.emissiveIntensity = 1.1 + Math.sin(t * 1.6 + i * 2) * 0.35));
      planet.rotation.y = t * 0.02;
      floorRunes.rotation.z = t * 0.05;
      halo.quaternion.copy(camera.quaternion);
      halo.visible = !worn;
      if (!worn) {
        gauntlet.group.position.set(PED.x, 2.55 + Math.sin(t * 1.4) * 0.12, PED.z);
        gauntlet.group.rotation.set(0, t * 0.6, 0);
        gauntlet.group.scale.setScalar(2.4);
      }
      gauntlet.gems.forEach((g, i) => g.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.15));
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
      gauntlet.mats.forEach((m) => m.dispose());
      keeper.dispose();
    },
  };
}
