import {
  AdditiveBlending,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";

/**
 * A hooded figure: a long robe turned on a lathe, a hood with a dark face and two eyes of light,
 * gold bands, and something in hand (a staff with a crystal, or a lantern). It floats a little
 * off the ground and faces +z. The Keeper of the realm and the Ferryman of the peak are both
 * made from it.
 */
export function hoodedFigure({ robe = "#1c1826", trim = "#e7b54a", eyes = "#ffd27a", hold = "staff", glow, tattered = false }) {
  const group = new Group();
  const body = new Group();
  group.add(body);
  const own = [];
  const std = (o) => {
    const m = new MeshStandardMaterial(o);
    own.push(m);
    return m;
  };
  const basic = (o) => {
    const m = new MeshBasicMaterial(o);
    own.push(m);
    return m;
  };
  const put = (geo, mat, x, y, z, parent = body) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const cloth = std({ color: robe, roughness: 0.95, flatShading: true, side: DoubleSide });
  const gold = std({ color: trim, metalness: 0.8, roughness: 0.35, emissive: trim, emissiveIntensity: 0.25 });
  const light = basic({ color: eyes, toneMapped: false });

  // the robe, its hem ragged on the Ferryman
  const prof = [
    [0.95, 0],
    [0.88, 0.35],
    [0.74, 0.9],
    [0.6, 1.45],
    [0.52, 1.8],
    [0.5, 2.0],
    [0.36, 2.18],
    [0.05, 2.24],
  ].map(([r, y]) => new Vector2(r, y));
  const robeGeo = new LatheGeometry(prof, 18);
  if (tattered) {
    const p = robeGeo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.01) p.setY(i, (i % 3) * 0.13 + ((i * 7) % 5) * 0.03);
    robeGeo.computeVertexNormals();
  }
  put(robeGeo, cloth, 0, 0, 0);
  put(new ConeGeometry(0.76, 0.6, 9, 1, true), cloth, 0, 1.98, 0);
  // the hood: open at the front, a dark face inside, two eyes of light
  const hood = put(new SphereGeometry(0.44, 18, 12, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0, Math.PI * 0.72), cloth, 0, 2.3, 0);
  hood.scale.set(1, 1.2, 1.12);
  put(new SphereGeometry(0.36, 14, 10), basic({ color: "#040305" }), 0, 2.27, 0.02);
  const eyeL = put(new SphereGeometry(0.045, 8, 6), light, -0.11, 2.3, 0.33);
  const eyeR = put(new SphereGeometry(0.045, 8, 6), light, 0.11, 2.3, 0.33);
  // gold: the hem, the waist, a clasp at the throat
  const hem = put(new TorusGeometry(0.93, 0.035, 6, 30), gold, 0, tattered ? 0.3 : 0.05, 0);
  hem.rotation.x = Math.PI / 2;
  if (tattered) hem.visible = false;
  const waist = put(new TorusGeometry(0.66, 0.03, 6, 28), gold, 0, 1.2, 0);
  waist.rotation.x = Math.PI / 2;
  put(new OctahedronGeometry(0.07, 0), gold, 0, 1.95, 0.5);

  // a sleeve reaching out
  const sleeve = put(new CylinderGeometry(0.09, 0.17, 0.85, 8), cloth, 0.56, 1.62, 0.18);
  sleeve.rotation.set(0.5, 0, 0.42);

  const halo = (color, size) => {
    const m = new SpriteMaterial({ map: glow, color, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    own.push(m);
    const s = new Sprite(m);
    s.scale.setScalar(size);
    return s;
  };
  const eyeGlow = halo(eyes, 0.9);
  eyeGlow.position.set(0, 2.3, 0.36);
  body.add(eyeGlow);

  let held = null;
  let heldGlow = null;
  if (hold === "staff") {
    held = new Group();
    held.position.set(0.72, 0, 0.32);
    put(new CylinderGeometry(0.04, 0.05, 2.9, 6), gold, 0, 1.45, 0, held);
    put(new TorusGeometry(0.16, 0.025, 6, 16), gold, 0, 2.98, 0, held);
    put(new OctahedronGeometry(0.15, 0), basic({ color: eyes, toneMapped: false }), 0, 3.02, 0, held);
    heldGlow = halo(eyes, 1.4);
    heldGlow.position.set(0, 3.02, 0);
    held.add(heldGlow);
    body.add(held);
  } else if (hold === "lantern") {
    held = new Group();
    held.position.set(0.78, 1.36, 0.5);
    put(new CylinderGeometry(0.004, 0.004, 0.32, 3), gold, 0, 0.16, 0, held);
    put(new ConeGeometry(0.15, 0.12, 6), gold, 0, -0.02, 0, held);
    put(new CylinderGeometry(0.11, 0.11, 0.22, 6, 1, true), gold, 0, -0.18, 0, held).material = std({
      color: "#2a1a08",
      metalness: 0.6,
      roughness: 0.5,
      transparent: true,
      opacity: 0.45,
      side: DoubleSide,
    });
    put(new SphereGeometry(0.07, 10, 8), basic({ color: "#ffb35a", toneMapped: false }), 0, -0.18, 0, held);
    put(new BoxGeometry(0.26, 0.03, 0.26), gold, 0, -0.3, 0, held);
    heldGlow = halo("#ff9a3a", 2.2);
    heldGlow.position.set(0, -0.18, 0);
    held.add(heldGlow);
    body.add(held);
  }

  return {
    group,
    /** where the face is, for the camera */
    face: new Vector3(0, 2.3, 0),
    update(t) {
      body.position.y = 0.22 + Math.sin(t * 1.3) * 0.08;
      const k = 0.85 + Math.sin(t * 2.4) * 0.15;
      eyeGlow.material.opacity = k;
      eyeL.scale.setScalar(k);
      eyeR.scale.setScalar(k);
      if (hold === "lantern" && held) held.rotation.z = Math.sin(t * 1.1) * 0.12;
      if (heldGlow) heldGlow.material.opacity = 0.75 + Math.sin(t * 3.1) * 0.2;
    },
    dispose() {
      group.traverse((o) => o.geometry?.dispose());
      own.forEach((m) => m.dispose());
    },
  };
}

/**
 * The price of the Soul gem: a patch over one of Riff's eyes, gold-rimmed, with a strap. It
 * rides on his head bone; `riff` is what makeRiff() returns (before he is scaled).
 */
export function eyePatch(riff) {
  const head = riff.head;
  if (!head) return null;
  riff.scene.updateMatrixWorld(true);
  const s = head.getWorldScale(new Vector3()).x / (riff.scene.getWorldScale(new Vector3()).x || 1);
  const patch = new Group();
  const black = new MeshStandardMaterial({ color: "#0c0b0a", roughness: 0.85, metalness: 0.1 });
  const gold = new MeshStandardMaterial({ color: "#d8a64a", metalness: 0.85, roughness: 0.3 });
  // a shallow dome of leather over the eye, a gold rim, and the strap up across the face
  const R = 0.85;
  const dome = new Mesh(new SphereGeometry(R, 24, 6, 0, Math.PI * 2, 0, Math.PI * 0.2), black);
  dome.rotation.x = Math.PI / 2;
  dome.position.z = -R * Math.cos(Math.PI * 0.2);
  const rim = new Mesh(new TorusGeometry(0.5, 0.045, 6, 30), gold);
  const strap = new Mesh(new BoxGeometry(0.78, 0.1, 0.04), black);
  strap.position.set(-0.62, 0.55, -0.03);
  strap.rotation.z = -0.55;
  patch.add(dome, rim, strap);
  patch.traverse((o) => o.isMesh && (o.castShadow = true));
  patch.position.set(0.72, 0.66, 1.2).divideScalar(s);
  patch.scale.setScalar(1 / s);
  patch.visible = false;
  head.add(patch);
  return {
    get on() {
      return patch.visible;
    },
    set on(v) {
      patch.visible = v;
    },
    dispose() {
      patch.traverse((o) => o.geometry?.dispose());
      black.dispose();
      gold.dispose();
    },
  };
}
