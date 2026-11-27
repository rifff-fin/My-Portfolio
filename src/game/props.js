import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  ShaderMaterial,
} from "three";
import { canvasTexture, CREAM, glowTexture, textPlane } from "./kit";

/**
 * The world's scenery: low-poly trees and rocks off the path, lamp posts along it with warm
 * pools of light (painted glows, not lights, to stay quick on phones), fireflies, benches and
 * the start arch. Nothing here is interactive except that you can't walk through it.
 */
export function buildProps({ scene, mats, pathPoints, stations, block, small, clear = [] }) {
  const rand = mulberry(7);
  const nearPath = (x, z, d) => pathPoints.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < d * d);
  // the stops, and any other place to keep clear (the Bifrost pad): { at: [x, z] }
  const spots = [...stations, ...clear];
  const nearStop = (x, z, d) => spots.some((s) => (s.at[0] - x) ** 2 + (s.at[1] - z) ** 2 < d * d);
  const o = new Object3D();

  /* ---------- trees ---------- */
  const TREES = small ? 45 : 70;
  const trunkGeo = new CylinderGeometry(0.1, 0.16, 1.4, 6);
  trunkGeo.translate(0, 0.7, 0);
  const crownGeo = new IcosahedronGeometry(1, 0);
  const trunks = new InstancedMesh(trunkGeo, new MeshStandardMaterial({ color: "#3a2c22", roughness: 0.9 }), TREES);
  const crowns = new InstancedMesh(crownGeo, new MeshStandardMaterial({ roughness: 0.85, flatShading: true }), TREES);
  const greens = ["#26372c", "#2e3f2c", "#203029", "#34432e", "#3b3a26"].map((c) => new Color(c));
  let placed = 0;
  for (let tries = 0; placed < TREES && tries < 4000; tries++) {
    const side = rand() < 0.5 ? -1 : 1;
    const x = side * (8 + rand() * 12);
    const z = 8 - rand() * 142;
    if (nearPath(x, z, 4.2) || nearStop(x, z, 7.5)) continue;
    const s = 0.8 + rand() * 0.9;
    o.position.set(x, 0, z);
    o.rotation.set(0, rand() * 6.28, 0);
    o.scale.set(s, s * (0.9 + rand() * 0.5), s);
    o.updateMatrix();
    trunks.setMatrixAt(placed, o.matrix);
    o.position.y = 1.4 * o.scale.y + 0.7 * s;
    o.scale.set(s * 1.1, s * (1.2 + rand() * 0.6), s * 1.1);
    o.updateMatrix();
    crowns.setMatrixAt(placed, o.matrix);
    crowns.setColorAt(placed, greens[Math.floor(rand() * greens.length)]);
    block(x, z, 0.35 * s);
    placed++;
  }
  trunks.count = crowns.count = placed;
  trunks.castShadow = crowns.castShadow = true;
  crowns.receiveShadow = true;
  scene.add(trunks, crowns);

  /* ---------- rocks ---------- */
  const ROCKS = small ? 30 : 45;
  const rocks = new InstancedMesh(
    new DodecahedronGeometry(0.42, 0),
    new MeshStandardMaterial({ color: "#3b3936", roughness: 0.95, flatShading: true }),
    ROCKS
  );
  let r = 0;
  for (let tries = 0; r < ROCKS && tries < 3000; tries++) {
    const x = (rand() - 0.5) * 34;
    const z = 8 - rand() * 142;
    if (nearPath(x, z, 2.6) || nearStop(x, z, 5.5)) continue;
    const s = 0.5 + rand() * 1.3;
    o.position.set(x, 0.12 * s, z);
    o.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    o.scale.set(s, s * 0.7, s);
    o.updateMatrix();
    rocks.setMatrixAt(r, o.matrix);
    if (s > 1) block(x, z, 0.38 * s);
    r++;
  }
  rocks.count = r;
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  scene.add(rocks);

  /* ---------- lamp posts along the path, with painted pools of light ---------- */
  const glow = glowTexture();
  const poolMat = new MeshBasicMaterial({ map: glow, color: "#ffcf9a", transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const haloMat = new MeshBasicMaterial({ map: glow, color: "#fff0d8", transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const halos = [];
  for (let i = 1; i < pathPoints.length - 1; i += 14) {
    const p = pathPoints[i];
    const q = pathPoints[i + 1];
    const nx = -(q.z - p.z);
    const nz = q.x - p.x;
    const len = Math.hypot(nx, nz) || 1;
    const side = (i / 14) % 2 ? 1 : -1;
    const x = p.x + (nx / len) * 2.7 * side;
    const z = p.z + (nz / len) * 2.7 * side;
    if (nearStop(x, z, 9)) continue; // keep the stops (and their screens) clear
    const pole = new Mesh(new CylinderGeometry(0.05, 0.07, 3.2, 8), mats.pole);
    pole.position.set(x, 1.6, z);
    pole.castShadow = true;
    const head = new Mesh(new BoxGeometry(0.3, 0.12, 0.3), mats.pole);
    head.position.set(x, 3.22, z);
    const bulb = new Mesh(new BoxGeometry(0.2, 0.05, 0.2), mats.bulb);
    bulb.position.set(x, 3.14, z);
    const pool = new Mesh(new PlaneGeometry(5.5, 5.5), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.03, z);
    const halo = new Mesh(new PlaneGeometry(1.4, 1.4), haloMat);
    halo.position.set(x, 3.1, z);
    halos.push(halo);
    scene.add(pole, head, bulb, pool, halo);
    block(x, z, 0.2);
  }

  /* ---------- benches near some stops ---------- */
  [1, 3, 6].forEach((k) => {
    const s = stations[k];
    if (!s) return;
    const side = s.at[0] >= 0 ? -1 : 1;
    const x = s.at[0] + side * 2.6;
    const z = s.at[1] + 2.5;
    const seat = new Mesh(new BoxGeometry(1.6, 0.08, 0.5), mats.dark);
    seat.position.set(x, 0.48, z);
    const back = new Mesh(new BoxGeometry(1.6, 0.45, 0.06), mats.dark);
    back.position.set(x, 0.78, z + 0.24);
    [-0.7, 0.7].forEach((dx) => {
      const leg = new Mesh(new BoxGeometry(0.06, 0.48, 0.45), mats.pole);
      leg.position.set(x + dx, 0.24, z);
      scene.add(leg);
    });
    seat.castShadow = back.castShadow = true;
    scene.add(seat, back);
    block(x - 0.5, z, 0.45);
    block(x + 0.5, z, 0.45);
  });

  /* ---------- the start arch ---------- */
  [-3.4, 3.4].forEach((x) => {
    const post = new Mesh(new BoxGeometry(0.22, 3.8, 0.22), mats.pole);
    post.position.set(x, 1.9, 1.2);
    post.castShadow = true;
    scene.add(post);
    block(x, 1.2, 0.3);
  });
  const banner = textPlane(
    canvasTexture(1024, 160, (g, w, h) => {
      g.fillStyle = "#1d1b19";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ff7a1b";
      g.fillRect(0, h - 10, w, 10);
      g.fillStyle = CREAM;
      g.font = "500 54px Archivo, sans-serif";
      g.textAlign = "center";
      g.fillText("Start — a walk through my work", w / 2, 98);
    }),
    6.6,
    1.03
  );
  banner.position.set(0, 3.55, 1.2);
  banner.material.side = 2;
  scene.add(banner);

  /* ---------- fireflies ---------- */
  const N = small ? 160 : 260;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (rand() - 0.5) * 30;
    pos[i * 3 + 1] = 0.4 + rand() * 3.2;
    pos[i * 3 + 2] = 8 - rand() * 140;
    seed[i] = rand() * 100;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new BufferAttribute(seed, 1));
  const fireflyMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: small ? 220 : 320 } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uScale;
      attribute float aSeed;
      varying float vA;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.4 + aSeed) * 0.6;
        p.y += sin(uTime * 0.7 + aSeed * 1.7) * 0.35;
        p.z += cos(uTime * 0.3 + aSeed * 0.9) * 0.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 2.2 + aSeed * 3.0), 3.0);
        gl_PointSize = uScale * 0.06 / -mv.z * 10.0;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA;
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * a, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const fireflies = new Points(geo, fireflyMat);
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  return {
    update(t, camera) {
      fireflyMat.uniforms.uTime.value = t;
      halos.forEach((h) => h.quaternion.copy(camera.quaternion));
    },
  };
}

/** A small seeded random, so the scenery is the same on every visit. */
function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
