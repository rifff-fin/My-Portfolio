import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ConeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  MeshBasicMaterial,
  SphereGeometry,
  SRGBColorSpace,
} from "three";

/**
 * The world round Riff's path, in the welcome screen's light: a night sky that glows orange
 * toward the end of the path (where "Fin." is), stars, low-poly hills rising on every side of
 * the play area, and far mountains that fade into the glow. The middle stays flat: Riff walks
 * at y = 0.
 */
export const SKY_FOG = "#1a0c06";

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// the ground's height: flat where you play, hills beyond (BOUNDS in world.js is |x| ≤ 19)
const height = (x, z) => {
  const edge = Math.max(smooth(21, 40, Math.abs(x)), smooth(13, 34, z), smooth(-137, -162, z));
  if (edge <= 0) return 0;
  const n = Math.sin(x * 0.19 + z * 0.07) * 1.6 + Math.sin(x * 0.07 - z * 0.23) * 2.2 + Math.sin(x * 0.41 + z * 0.37) * 0.8;
  return edge * (4 + n + edge * 9);
};

export function buildScenery({ scene, small }) {
  const disposables = [];

  /* ---------- the ground and its hills ---------- */
  const W = 190;
  const L = 320;
  const Z0 = -62;
  const geo = new PlaneGeometry(W, L, small ? 64 : 96, small ? 108 : 160);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = -p.getY(i) + Z0;
    p.setZ(i, height(x, z));
  }
  geo.computeVertexNormals();
  const ground = new Mesh(geo, new MeshStandardMaterial({ color: "#21160f", roughness: 1, flatShading: true }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = Z0;
  ground.receiveShadow = true;
  scene.add(ground);
  disposables.push(geo, ground.material);

  /* ---------- far mountains: silhouettes against the glow ---------- */
  const mountMat = new MeshStandardMaterial({ color: "#140b07", roughness: 1, flatShading: true });
  disposables.push(mountMat);
  const peaks = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 118 + ((i * 37) % 19);
    const h = 26 + ((i * 53) % 30);
    const g = new ConeGeometry(18 + ((i * 29) % 14), h, 5 + (i % 3));
    disposables.push(g);
    const m = new Mesh(g, mountMat);
    m.position.set(Math.cos(a) * r * 0.85, h / 2 - 4, Z0 + Math.sin(a) * r * 1.45);
    m.rotation.y = i * 1.3;
    scene.add(m);
    peaks.push(m);
  }

  /* ---------- the sky: dark above, the orange glow low ahead, stars ---------- */
  const sky = new Group();
  // painted once: dark above, a warm band at the horizon, the glow where the path ends (−z)
  const skyTex = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const g = c.getContext("2d");
    const v = g.createLinearGradient(0, 0, 0, 512);
    v.addColorStop(0, "#040201");
    v.addColorStop(0.36, "#0b0503");
    v.addColorStop(0.49, "#2a1207");
    v.addColorStop(0.53, "#160904");
    v.addColorStop(1, "#080402");
    g.fillStyle = v;
    g.fillRect(0, 0, 1024, 512);
    // on a sphere's UVs, straight ahead (−z) is u = 0.75
    for (const [rx, ry, a] of [
      [260, 70, 0.55],
      [120, 34, 0.75],
    ]) {
      g.save();
      g.translate(768, 252);
      g.scale(1, ry / rx);
      const r = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      r.addColorStop(0, `rgba(255,120,30,${a})`);
      r.addColorStop(0.5, `rgba(255,95,20,${a * 0.35})`);
      r.addColorStop(1, "rgba(255,90,20,0)");
      g.fillStyle = r;
      g.fillRect(-rx, -rx, rx * 2, rx * 2);
      g.restore();
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  })();
  const dome = new Mesh(
    new SphereGeometry(170, 48, 24),
    new MeshBasicMaterial({ map: skyTex, side: BackSide, fog: false, depthWrite: false, toneMapped: false })
  );
  dome.renderOrder = -1;
  sky.add(dome);
  disposables.push(dome.geometry, dome.material, skyTex);

  const STARS = small ? 260 : 520;
  const sp = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const y = 0.12 + Math.abs(Math.sin(i * 12.9898)) * 0.88;
    const a = i * 2.399963;
    const r = Math.sqrt(1 - y * y);
    sp.set([Math.cos(a) * r * 160, y * 160, Math.sin(a) * r * 160], i * 3);
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute("position", new BufferAttribute(sp, 3));
  const starMat = new PointsMaterial({ color: "#ffe6c8", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false, depthWrite: false });
  const stars = new Points(starGeo, starMat);
  stars.renderOrder = -1;
  sky.add(stars);
  disposables.push(starGeo, starMat);
  scene.add(sky);

  const fogMain = { color: SKY_FOG, near: 34, far: 125 };
  let realm = false;
  let starLevel = 0.65;

  return {
    /** the land and the far mountains: never turned to dust */
    keep: [ground, sky, ...peaks],
    /**
     * Somewhere else: its own sky texture, haze ({ color, near, far }) and stars, and none of our
     * land. `null`: back on the path, under our sky.
     */
    setSky(o) {
      realm = Boolean(o);
      dome.material.map = o ? o.tex : skyTex;
      dome.material.needsUpdate = true;
      const f = o ? o.fog : fogMain;
      if (scene.fog) {
        scene.fog.color.set(f.color);
        scene.fog.near = f.near;
        scene.fog.far = f.far;
      }
      stars.visible = !o || o.stars !== false;
      starLevel = o ? 0.9 : 0.65;
      ground.visible = !o;
      peaks.forEach((m) => (m.visible = !o));
    },
    get realm() {
      return realm;
    },
    /** the sky stays round the camera, as if infinitely far */
    update(camera, t) {
      sky.position.copy(camera.position);
      starMat.opacity = starLevel + Math.sin(t * 0.7) * 0.1;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
