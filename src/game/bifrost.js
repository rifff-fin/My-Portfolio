import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

/**
 * The Bifrost (the rainbow bridge of Norse myth): a column of rainbow light that comes down,
 * lifts Riff away and sets him down somewhere else, burning a circle of runes into the ground
 * where it lands. `strike(at)` brings the beam down at a point; `glyph(at)` leaves the runes;
 * the pads (`pad(...)`) are where you can call it yourself.
 */

const tex = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};

// a circle of runes, coloured round the rainbow
const runeTexture = () =>
  tex(512, 512, (g, w) => {
    const c = w / 2;
    const hue = g.createConicGradient(0, c, c);
    for (let i = 0; i <= 6; i++) hue.addColorStop(i / 6, `hsl(${(i * 60) % 360}, 95%, 66%)`);
    g.strokeStyle = hue;
    g.fillStyle = hue;
    g.lineCap = "round";
    const ring = (r, lw) => {
      g.lineWidth = lw;
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.stroke();
    };
    ring(244, 6);
    ring(226, 2);
    ring(150, 3);
    ring(132, 1.5);
    // runes between the outer rings: short strokes in little groups
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      g.save();
      g.translate(c + Math.cos(a) * 190, c + Math.sin(a) * 190);
      g.rotate(a + Math.PI / 2);
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(0, -14);
      g.lineTo(0, 14);
      const k = Math.floor(rnd() * 4);
      if (k === 0) g.lineTo(9, 4);
      if (k === 1) {
        g.moveTo(0, -6);
        g.lineTo(9, -14);
      }
      if (k === 2) {
        g.moveTo(-8, 0);
        g.lineTo(8, 0);
      }
      if (k === 3) {
        g.moveTo(0, 2);
        g.lineTo(-9, -8);
      }
      g.stroke();
      g.restore();
    }
    // the knot in the middle: interlaced arcs
    g.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.beginPath();
      g.arc(c + Math.cos(a) * 62, c + Math.sin(a) * 62, 62, a + 2.2, a + 4.1);
      g.stroke();
    }
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      g.fillRect(c + Math.cos(a) * 236 - 1.5, c + Math.sin(a) * 236 - 1.5, 3, 3);
    }
  });

// the beam: rainbow streaks, bright below, fading up into the sky
const beamTexture = () => {
  const t = tex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let seed = 9;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 140; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const len = 40 + rnd() * 220;
      g.strokeStyle = `hsla(${(x / w) * 360}, 100%, ${62 + rnd() * 25}%, ${0.25 + rnd() * 0.6})`;
      g.lineWidth = 1 + rnd() * 4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + len);
      g.stroke();
      g.beginPath(); // wrap round so the streaks tile
      g.moveTo(x, y - h);
      g.lineTo(x, y - h + len);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(3, 1.5);
  return t;
};

const additive = (map, extra = {}) =>
  new MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    ...extra,
  });

export function createBifrost({ scene }) {
  const runes = runeTexture();
  const streaks = beamTexture();
  const disposables = [runes, streaks];

  // the beam, its white core, and the runes under it
  const beam = new Group();
  const outer = new Mesh(new CylinderGeometry(1.3, 1.3, 90, 32, 1, true), additive(streaks));
  const core = new Mesh(new CylinderGeometry(0.42, 0.42, 90, 16, 1, true), additive(null, { color: "#fff6e6" }));
  outer.position.y = core.position.y = 45;
  const under = new Mesh(new PlaneGeometry(7, 7), additive(runes));
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.05;
  beam.add(outer, core, under);
  beam.visible = false;
  scene.add(beam);
  disposables.push(outer.geometry, outer.material, core.geometry, core.material, under.geometry, under.material);

  // the runes left on the ground where it landed, fading
  const burn = new Mesh(new PlaneGeometry(6, 6), additive(runes));
  burn.rotation.x = -Math.PI / 2;
  burn.position.y = 0.04;
  burn.visible = false;
  scene.add(burn);
  disposables.push(burn.geometry, burn.material);

  let level = 0; // how bright the beam is, 0..1
  let target = 0;
  let burnLeft = 0;

  const pads = [];
  // the pillars' rainbow caps, shared by every pad
  const caps = Array.from({ length: 6 }, (_, i) => new MeshBasicMaterial({ color: `hsl(${i * 60}, 95%, 62%)`, toneMapped: false }));
  disposables.push(...caps);
  return {
    /** bring the beam down here (it stays until `release`) */
    strike(at) {
      beam.position.set(at.x, 0, at.z);
      beam.visible = true;
      target = 1;
    },
    release() {
      target = 0;
    },
    /** leave the runes on the ground here */
    glyph(at) {
      burn.position.set(at.x, 0.04, at.z);
      burn.visible = true;
      burnLeft = 5;
    },
    /** a pad: a dark disc with a gold rim and the runes, pillars round it with rainbow caps;
     *  `beacon`: a soft column of rainbow light over it, to be seen from afar */
    pad(x, z, { mats, block, parent = scene, beacon = false }) {
      const g = new Group();
      g.position.set(x, 0, z);
      const disc = new Mesh(new CylinderGeometry(2.6, 2.8, 0.24, 40), mats.dark);
      disc.position.y = 0.12;
      disc.receiveShadow = true;
      const rim = new Mesh(new CylinderGeometry(2.66, 2.66, 0.06, 40, 1, true), mats.gold);
      rim.position.y = 0.24;
      const face = new Mesh(new CircleGeometry(2.45, 48), additive(runes, { opacity: 0.55 }));
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.26;
      g.add(disc, rim, face);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2; // none straight ahead or behind: the ways on and off stay open
        const px = Math.cos(a) * 3.3;
        const pz = Math.sin(a) * 3.3;
        const post = new Mesh(new CylinderGeometry(0.12, 0.16, 1.5, 8), mats.pole);
        post.position.set(px, 0.75, pz);
        post.castShadow = true;
        const cap = new Mesh(new CylinderGeometry(0.17, 0.17, 0.14, 8), caps[i]);
        cap.position.set(px, 1.55, pz);
        g.add(post, cap);
        block(x + px, z + pz, 0.2);
      }
      let glow = null;
      if (beacon) {
        glow = new Mesh(new CylinderGeometry(1.9, 2.3, 34, 32, 1, true), additive(streaks, { opacity: 0.2 }));
        glow.position.y = 17;
        g.add(glow);
        disposables.push(glow.geometry, glow.material);
      }
      parent.add(g);
      pads.push({ g, face, glow });
      return g;
    },
    /** take a pad down again (with the place it stood in) */
    unpad(g) {
      const i = pads.findIndex((p) => p.g === g);
      if (i < 0) return;
      const [{ face }] = pads.splice(i, 1);
      g.removeFromParent();
      g.traverse((o) => o.geometry?.dispose());
      face.material.dispose();
    },
    get busy() {
      return level > 0.01 || target > 0;
    },
    update(dt, t) {
      level += (target - level) * (1 - Math.exp(-dt * (target ? 9 : 4)));
      if (level < 0.005 && !target) {
        level = 0;
        beam.visible = false;
      }
      outer.material.opacity = level * 0.95;
      core.material.opacity = level * 0.7;
      under.material.opacity = level;
      outer.scale.set(0.6 + level * 0.4, 1, 0.6 + level * 0.4);
      streaks.offset.y = -t * 1.6;
      under.rotation.z = t * 0.9;
      if (burnLeft > 0) {
        burnLeft = Math.max(0, burnLeft - dt);
        burn.material.opacity = Math.min(1, burnLeft / 2) * 0.85;
        burn.rotation.z = t * 0.3;
        if (!burnLeft) burn.visible = false;
      }
      for (const p of pads) {
        p.face.material.opacity = 0.45 + Math.sin(t * 2) * 0.12;
        p.face.rotation.z = t * 0.25;
        // the beacon breathes, and gives way while the beam itself is down
        if (p.glow) p.glow.material.opacity = (0.16 + Math.sin(t * 1.6) * 0.06) * (1 - level);
      }
    },
    /** what the snap must leave alone: the bridge is not of this world */
    get keep() {
      return [beam, burn, ...pads.map((p) => p.g)];
    },
    pads,
    runes,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
