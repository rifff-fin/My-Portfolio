import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  BoxGeometry,
  CatmullRomCurve3,
  Clock,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Scene,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  Vector2,
  Vector3,
  VideoTexture,
  WebGLRenderer,
} from "three";
import { makeRiff } from "../riff/riffModel";
import { LOGO_BOX, LOGO_CIRCLE, LOGO_FOOT, LOGO_PATH, LOGO_STROKE } from "../brand/finLogo";
import { STATIONS } from "./stations";
import { boardTexture, canvasTexture, CREAM, glowTexture, labelTexture, makeMaterials, ORANGE, textPlane } from "./kit";
import { buildProps } from "./props";
import { buildTimeZone } from "./timeZone";
import { buildChallenge } from "./challenge";
import { buildScenery, SKY_FOG } from "./scenery";
import { createBifrost } from "./bifrost";
import { buildRealm, nebulaTexture, REALM } from "./realm";
import { createSnap } from "./snap";
import { ANCHOR, buildPlace, PAD_Z } from "./places";
import { GEM, GEMS, SETTINGS } from "./gems";
import { eyePatch } from "./figures";
import { sfx } from "./audio";

/**
 * Riff's world: a night park with a dashed path that winds past one stop per chapter. Walk
 * Riff (WASD / arrows, Shift to run, Space to jump, or the touch stick); the camera follows.
 * Collect the time shards (quick ones in a row build a combo, up to ×5), find the hourglasses,
 * ride the boost pads, dodge what is in the way (three hearts; a hit knocks you back), and
 * every stop is a checkpoint with a card. Reaching "Fin." ends the run with bonuses and stars.
 * By the start, the Bifrost travels to another realm, where the Keeper and the Gauntlet wait;
 * from there it goes on to the worlds of the six gems (places.js). Set all six, and you can snap.
 * The UI drives the modes: intro (title screen), play, pause, show (the results), talk (a
 * conversation, or choosing where the Bifrost goes) and cine (a moment the camera holds on).
 */

const BOUNDS = { x: 19, zMin: -133, zMax: 9 };
const HEARTS = 3;

export async function createWorld(canvas, { onNear, onProgress, onStats, onEvent } = {}) {
  const small = window.innerWidth < 760 || window.matchMedia("(pointer: coarse)").matches;
  onProgress?.(0.1);
  await document.fonts?.ready;
  await Promise.all(
    ["500 92px Archivo", "400 36px Inter", "500 30px 'JetBrains Mono'"].map((f) =>
      document.fonts?.load(f).catch(() => {})
    )
  );
  const mats = makeMaterials();
  const glow = glowTexture();

  /* ---------- renderer, scene, camera, light ---------- */
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  renderer.setClearColor("#050302");
  const scene = new Scene();
  scene.fog = new Fog(SKY_FOG, 34, 125);
  const camera = new PerspectiveCamera(42, 1, 0.1, 400);
  // the welcome screen's light: an orange glow ahead (toward Fin.), the night behind you
  const hemi = new HemisphereLight(new Color("#ffcfa0"), new Color("#120804"), 0.95);
  scene.add(hemi);
  const fill = new DirectionalLight(new Color("#ffe2c4"), 0.6);
  scene.add(fill, fill.target);
  const sun = new DirectionalLight(new Color("#ffb070"), 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  /* ---------- the land, the sky, and the path ---------- */
  const scenery = buildScenery({ scene, small });

  const curve = new CatmullRomCurve3(
    [new Vector3(0, 0, 8), ...STATIONS.map((s) => new Vector3(s.at[0], 0, s.at[1])), new Vector3(0, 0, -132)],
    false,
    "centripetal"
  );
  const pathPoints = curve.getSpacedPoints(220);
  const dashes = Math.floor(curve.getLength() / 1.1);
  const dashMesh = new InstancedMesh(new BoxGeometry(0.18, 0.02, 0.6), new MeshStandardMaterial({ color: "#4a2a14", emissive: "#ff7a1b", emissiveIntensity: 0.45, roughness: 0.9 }), dashes);
  const o3 = new Object3D();
  for (let i = 0; i < dashes; i++) {
    const t = i / dashes;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    o3.position.set(p.x, 0.012, p.z);
    o3.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    o3.updateMatrix();
    dashMesh.setMatrixAt(i, o3.matrix);
  }
  dashMesh.receiveShadow = true;
  scene.add(dashMesh);

  /* ---------- helpers ---------- */
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });
  const blockLine = (x1, z1, x2, z2, r) => {
    const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / r));
    for (let i = 0; i <= n; i++) block(x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n, r);
  };
  const add = (geo, material, x, y, z, { shadow = true, parent = scene } = {}) => {
    const m = new Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const rings = STATIONS.map((s) => {
    const ring = new Mesh(new RingGeometry(1.15, 1.32, 48), new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.55, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(s.at[0], 0.02, s.at[1]);
    scene.add(ring);
    return ring;
  });

  const lamp = (x, z, side = 1) => {
    add(new CylinderGeometry(0.07, 0.1, 4.6, 12), mats.pole, x, 2.3, z);
    add(new BoxGeometry(1.3, 0.06, 0.08), mats.pole, x + side * 0.6, 4.5, z);
    add(new BoxGeometry(0.4, 0.14, 0.26), mats.pole, x + side * 1.2, 4.42, z);
    add(new SphereGeometry(0.11, 16, 12), mats.bulb, x + side * 1.2, 4.32, z, { shadow: false });
    const spot = new SpotLight(new Color("#fff3e2"), 55, 14, 0.62, 0.65, 1.4);
    spot.position.set(x + side * 1.2, 4.3, z);
    spot.target.position.set(x + side * 1.2, 0, z);
    scene.add(spot, spot.target);
    const cone = new Mesh(
      new ConeGeometry(1.9, 4.3, 32, 1, true),
      new MeshBasicMaterial({ color: "#fff1dc", transparent: true, opacity: 0.07, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
    );
    cone.position.set(x + side * 1.2, 2.15, z);
    scene.add(cone);
    block(x, z, 0.3);
  };

  /* ---------- the stops ---------- */
  const screens = [];
  const crates = [];
  let timeZone = null;

  for (let si = 0; si < STATIONS.length; si++) {
    const s = STATIONS[si];
    const [ax, az] = s.at;
    const side = ax >= 0 ? 1 : -1;

    if (s.kind === "start") {
      lamp(-2.6, -3.2, 1);
      lamp(4.4, -3.2, -1);
      const name = textPlane(
        canvasTexture(1024, 400, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.fillStyle = CREAM;
          g.font = "500 132px Archivo, sans-serif";
          g.fillText("Abdullah", 20, 140);
          g.fillText("Al Rifat", 20, 280);
          g.fillStyle = "#ff7a1b";
          g.fillRect(500, 252, 26, 26);
          g.font = "500 30px 'JetBrains Mono', monospace";
          g.fillText("FULL-STACK DEVELOPER · FOUNDER, FIN PROJUKTI", 24, 360);
        }),
        5.2,
        2.03
      );
      name.material.transparent = true;
      name.position.set(-3.2, 1.9, -5.4);
      scene.add(name);
      continue;
    }

    if (s.kind === "sign") {
      const bx = ax + side * 3.4;
      add(new CylinderGeometry(0.08, 0.08, 1.6, 10), mats.pole, bx - 1.6, 0.8, az - 1);
      add(new CylinderGeometry(0.08, 0.08, 1.6, 10), mats.pole, bx + 1.6, 0.8, az - 1);
      add(new BoxGeometry(4, 2.5, 0.14), mats.dark, bx, 2.6, az - 1);
      const face = textPlane(boardTexture(s), 3.86, 2.41);
      face.position.set(bx, 2.6, az - 0.92);
      scene.add(face);
      blockLine(bx - 1.9, az - 1, bx + 1.9, az - 1, 0.35);
      continue;
    }

    if (s.kind === "logo") {
      const S = 4.2 / LOGO_BOX.h;
      const g = new Group();
      const t = LOGO_STROKE * S;
      for (let i = 0; i < LOGO_PATH.length - 1; i++) {
        const [x1, y1] = LOGO_PATH[i];
        const [x2, y2] = LOGO_PATH[i + 1];
        const len = Math.hypot(x2 - x1, y2 - y1) * S;
        const seg = add(new BoxGeometry(len + t, t, t * 0.9), mats.orange, 0, 0, 0, { parent: g });
        seg.position.set(((x1 + x2) / 2 - LOGO_BOX.x - LOGO_BOX.w / 2) * S, (LOGO_BOX.y + LOGO_BOX.h - (y1 + y2) / 2) * S, 0);
        seg.rotation.z = -Math.atan2(y2 - y1, x2 - x1);
      }
      const foot = add(new BoxGeometry(LOGO_FOOT.w * S, LOGO_FOOT.h * S, t * 0.9), mats.orange, 0, 0, 0, { parent: g });
      foot.position.set((LOGO_FOOT.x + LOGO_FOOT.w / 2 - LOGO_BOX.x - LOGO_BOX.w / 2) * S, (LOGO_BOX.y + LOGO_BOX.h - LOGO_FOOT.y - LOGO_FOOT.h / 2) * S, 0);
      const node = add(new SphereGeometry(LOGO_CIRCLE.r * S, 32, 20), mats.orange, 0, 0, 0, { parent: g });
      node.position.set((LOGO_CIRCLE.cx - LOGO_BOX.x - LOGO_BOX.w / 2) * S, (LOGO_BOX.y + LOGO_BOX.h - LOGO_CIRCLE.cy) * S, 0);
      g.position.set(ax + side * 3.6, 0.35, az - 1.5);
      g.rotation.y = -side * 0.35;
      scene.add(g);
      add(new CylinderGeometry(1.9, 2.1, 0.35, 40), mats.dark, ax + side * 3.6, 0.175, az - 1.5);
      block(ax + side * 3.6, az - 1.5, 2.1);
      const label = textPlane(boardTexture({ ...s, facts: [] }, 1024, 420), 3.2, 1.31);
      label.position.set(ax - side * 2.6, 1.6, az - 3.2);
      scene.add(label);
      add(new BoxGeometry(3.3, 1.4, 0.1), mats.dark, ax - side * 2.6, 1.6, az - 3.27);
      add(new CylinderGeometry(0.07, 0.07, 0.9, 8), mats.pole, ax - side * 2.6, 0.45, az - 3.27);
      block(ax - side * 2.6, az - 3.27, 0.5);
      continue;
    }

    if (s.kind === "time") {
      timeZone = buildTimeZone({ scene, mats, station: s, nextStation: STATIONS[si + 1], curve, block, small });
      continue;
    }

    if (s.kind === "crates") {
      s.crates.forEach((label, i) => {
        const tex = canvasTexture(256, 256, (g, w, h) => {
          g.fillStyle = "#2b2724";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "#ff7a1b";
          g.lineWidth = 10;
          g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = CREAM;
          g.font = `500 ${label.length > 7 ? 38 : 48}px Archivo, sans-serif`;
          g.textAlign = "center";
          g.fillText(label, w / 2, h / 2 + 16);
        });
        const m = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ map: tex, roughness: 0.7 }));
        const cx = ax + side * (2.4 + (i % 4) * 1.35);
        const cz = az + 2 - Math.floor(i / 4) * 1.5;
        m.position.set(cx, 0.5, cz);
        m.rotation.y = (Math.random() - 0.5) * 0.5;
        m.castShadow = true;
        m.receiveShadow = true;
        scene.add(m);
        crates.push({ mesh: m, x: cx, z: cz, vx: 0, vz: 0, spin: 0, r: 0.56, home: [cx, cz] });
      });
      continue;
    }

    if (s.kind === "screens") {
      // an arc beside the path (to the right of the stop, inside the ring the trees keep clear),
      // each screen turned toward you as you come up the path; the path itself stays open
      s.screens.forEach((p, i) => {
        const phi = (i / Math.max(1, s.screens.length - 1)) * 1.22;
        const sx = ax + side * Math.cos(phi) * 5.8;
        const sz = az - Math.sin(phi) * 5.8;
        const holder = new Group();
        holder.position.set(sx, 0, sz);
        holder.rotation.y = Math.atan2(ax - sx, az + 6 - sz);
        scene.add(holder);
        add(new BoxGeometry(3.5, 1.86, 0.16), mats.dark, 0, 2.25, 0, { parent: holder });
        add(new CylinderGeometry(0.06, 0.06, 1.4, 8), mats.pole, -1, 0.7, 0, { parent: holder });
        add(new CylinderGeometry(0.06, 0.06, 1.4, 8), mats.pole, 1, 0.7, 0, { parent: holder });
        const video = document.createElement("video");
        Object.assign(video, { src: p.video, muted: true, loop: true, playsInline: true, preload: "none" });
        video.setAttribute("playsinline", "");
        const vt = new VideoTexture(video);
        vt.colorSpace = SRGBColorSpace;
        const scr = new Mesh(new PlaneGeometry(3.3, 1.66), new MeshBasicMaterial({ color: "#111", toneMapped: false }));
        scr.position.set(0, 2.25, 0.09);
        holder.add(scr);
        const cap = textPlane(labelTexture(p.kicker.toUpperCase(), p.title, 768, 200), 2.2, 0.57);
        cap.position.set(0, 0.95, 0.12);
        holder.add(cap);
        const front = new Vector3(0, 0, 2.2).applyAxisAngle(new Vector3(0, 1, 0), holder.rotation.y).add(holder.position);
        screens.push({ video, tex: vt, mesh: scr, at: new Vector2(front.x, front.z), project: p, playing: false });
        // solid along the screen's own width (local x turned by the holder)
        const wx = Math.cos(holder.rotation.y);
        const wz = -Math.sin(holder.rotation.y);
        block(sx, sz, 0.9);
        block(sx - wx * 1.2, sz - wz * 1.2, 0.6);
        block(sx + wx * 1.2, sz + wz * 1.2, 0.6);
      });
      continue;
    }

    if (s.kind === "trophies") {
      const profile = [[0, 0], [0.32, 0], [0.32, 0.06], [0.1, 0.12], [0.07, 0.45], [0.36, 0.62], [0.42, 1.0], [0.38, 1.0], [0.32, 0.66], [0, 0.6]].map(
        ([x, y]) => new Vector2(x, y)
      );
      s.trophies.forEach(([year, what], i) => {
        const tx = ax + side * (2.4 + i * 1.7);
        const tz = az - 1 - (i % 2) * 0.6;
        add(new CylinderGeometry(0.55, 0.6, 1, 24), mats.dark, tx, 0.5, tz);
        const cup = add(new LatheGeometry(profile, 32), mats.gold, tx, 1, tz);
        cup.scale.setScalar(0.9);
        const plate = textPlane(labelTexture(year, what, 768, 300), 1.3, 0.51);
        plate.position.set(tx, 0.5, tz + 0.62);
        scene.add(plate);
        block(tx, tz, 0.65);
      });
      continue;
    }

    if (s.kind === "mailbox") {
      const mx = ax + side * 3;
      add(new CylinderGeometry(0.08, 0.08, 1.2, 10), mats.pole, mx, 0.6, az - 1);
      add(new BoxGeometry(0.8, 0.6, 1.1), mats.orange, mx, 1.45, az - 1);
      const top = add(new CylinderGeometry(0.4, 0.4, 1.1, 24, 1, false, 0, Math.PI), mats.orange, mx, 1.75, az - 1);
      top.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      add(new BoxGeometry(0.05, 0.5, 0.06), mats.pole, mx + 0.43, 1.75, az - 0.8);
      add(new BoxGeometry(0.06, 0.2, 0.3), new MeshStandardMaterial({ color: CREAM }), mx + 0.43, 1.92, az - 0.66);
      const sign = textPlane(boardTexture(s, 1024, 520), 3, 1.52);
      sign.position.set(ax - side * 2.8, 1.8, az - 2.5);
      scene.add(sign);
      add(new BoxGeometry(3.1, 1.6, 0.1), mats.dark, ax - side * 2.8, 1.8, az - 2.57);
      add(new CylinderGeometry(0.07, 0.07, 1, 8), mats.pole, ax - side * 2.8, 0.5, az - 2.57);
      block(mx, az - 1, 0.6);
      block(ax - side * 2.8, az - 2.57, 0.5);
      continue;
    }

    if (s.kind === "finale") {
      lamp(ax - 3.4, az - 2, 1);
      const fin = textPlane(
        canvasTexture(1024, 640, (g, w) => {
          g.clearRect(0, 0, w, 640);
          g.fillStyle = CREAM;
          g.font = "700 280px Archivo, sans-serif";
          g.textAlign = "center";
          g.fillText("Fin.", w / 2, 310);
          g.font = "500 34px Archivo, sans-serif";
          g.fillStyle = "rgba(244,230,210,0.85)";
          g.fillText("NOT BECAUSE IT’S OVER, BUT BECAUSE EVERY", w / 2, 450);
          g.fillText("ENDING BEGINS A NEW CHAPTER.", w / 2, 500);
        }),
        6,
        3.75
      );
      fin.material.transparent = true;
      fin.position.set(ax, 2.2, az - 4);
      scene.add(fin);
    }
  }
  onProgress?.(0.5);

  /* ---------- the Bifrost by the start, the other realm across it, and the snap ---------- */
  const PAD = { x: -9.5, z: 3.5 };
  const props = buildProps({ scene, mats, pathPoints, stations: STATIONS, block, small, clear: [{ at: [PAD.x, PAD.z] }] });
  const challenge = buildChallenge({ scene, mats, curve, stations: STATIONS, block, glow, small });
  const bifrost = createBifrost({ scene });
  bifrost.pad(PAD.x, PAD.z, { mats, block, beacon: true });
  const padSign = textPlane(labelTexture("BIFROST", "Travel to another realm", 768, 220), 2.8, 0.8);
  padSign.position.set(PAD.x + 3.3, 1.7, PAD.z + 1.8);
  padSign.rotation.y = 0.45;
  scene.add(padSign);
  const realm = buildRealm({ scene, mats, block, bifrost, small, glow });
  const nebula = nebulaTexture();
  const snaps = { main: createSnap({ scene, small }), realm: createSnap({ scene, small }), away: createSnap({ scene, small }) };
  onProgress?.(0.7);

  /* ---------- Riff ---------- */
  const riff = await makeRiff();
  const patch = eyePatch(riff);
  const scale = 1.7 / (riff.height || 1);
  riff.scene.scale.setScalar(scale);
  const player = new Group();
  riff.scene.position.y = -riff.ground * scale;
  player.add(riff.scene);
  scene.add(player);
  const shadowBlob = new Mesh(
    new PlaneGeometry(1.4, 1.4),
    new MeshBasicMaterial({ map: glow, color: "#000", transparent: true, opacity: 0.5, depthWrite: false })
  );
  shadowBlob.rotation.x = -Math.PI / 2;
  scene.add(shadowBlob);
  let palm = null;
  riff.scene.traverse((o) => {
    if (!palm && o.isBone && /^Palm2\.?R$/i.test(o.name)) palm = o;
  });
  if (!palm) riff.scene.traverse((o) => !palm && o.isBone && /^LowerArm\.?R$/i.test(o.name) && (palm = o));
  const mixer = new AnimationMixer(riff.scene);
  const actions = Object.fromEntries(Object.keys(riff.clips).map((k) => [k, mixer.clipAction(riff.clips[k])]));
  let current = actions.Idle.play();
  let oneShot = null;
  const fade = (name, { once = false } = {}) => {
    const next = actions[name];
    if (!next || (next === current && !once)) return;
    next.reset();
    next.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.play();
    current.crossFadeTo(next, 0.22, false);
    current = next;
    oneShot = once ? name : null;
  };
  mixer.addEventListener("finished", (e) => {
    if (e.action === current && oneShot) {
      oneShot = null;
      fade("Idle");
    }
  });
  onProgress?.(0.9);

  /* ---------- input ---------- */
  const keys = new Set();
  const stick = new Vector2();
  let jumpQueued = false;
  const KEYMAP = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", ShiftLeft: "run", ShiftRight: "run" };
  const onDown = (e) => {
    if (mode !== "play") return;
    if (e.target instanceof HTMLInputElement) return; // the volume slider has the arrows
    if (KEYMAP[e.code]) {
      keys.add(KEYMAP[e.code]);
      e.preventDefault();
    }
    if (e.code === "Space") {
      jumpQueued = true;
      e.preventDefault();
    }
  };
  const onUp = (e) => KEYMAP[e.code] && keys.delete(KEYMAP[e.code]);
  const onBlur = () => keys.clear();
  window.addEventListener("keydown", onDown);
  window.addEventListener("keyup", onUp);
  window.addEventListener("blur", onBlur);

  /* ---------- the run ---------- */
  // "intro": Riff waits at the start, facing you; "play": you walk him; "pause": everything
  // stops; "show": the run is over, Riff faces you on his stage.
  let mode = "intro";
  const START = new Vector3(0, 0, 5);
  const pos = START.clone();
  const vel = new Vector3();
  let vy = 0;
  let grounded = true;
  let facing = 0;
  let idleFor = 0;
  let near = null;
  let gt = 0; // game time: it only runs while the world is not paused
  const clock = new Clock();
  const fresh = () => ({
    score: 0,
    shards: 0,
    hourglasses: 0,
    hearts: HEARTS,
    hits: 0,
    time: 0,
    started: false,
    ended: false,
    checkpoint: 0,
    visited: new Set([0]),
    hurtUntil: 0,
    safeUntil: 0,
    boostUntil: 0,
    combo: 0,
    comboAt: -9,
    bestCombo: 0,
  });
  const run = fresh();
  const COMBO_WINDOW = 2.4;
  const pathU = (x, z) => {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < pathPoints.length; i++) {
      const d = (pathPoints[i].x - x) ** 2 + (pathPoints[i].z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best / (pathPoints.length - 1);
  };
  const stats = () => ({
    score: run.score,
    shards: run.shards,
    totalShards: challenge.totalShards - challenge.totalHourglasses,
    hourglasses: run.hourglasses,
    totalHourglasses: challenge.totalHourglasses,
    hearts: run.hearts,
    hits: run.hits,
    time: run.time,
    combo: run.combo,
    comboLeft: run.combo > 1 ? Math.max(0, 1 - (gt - run.comboAt) / COMBO_WINDOW) : 0,
    bestCombo: run.bestCombo,
    boosting: gt < run.boostUntil,
    along: pathU(pos.x, pos.z),
    visited: [...run.visited],
    checkpoint: run.checkpoint,
    started: run.started,
    ended: run.ended,
    realm: where !== "main",
    where,
    placeName: placeName(where),
    worn,
    gems: [...gems],
    eye: Boolean(patch?.on),
    dust: snapHere().state,
  });
  let statsAt = 0;
  const camPos = new Vector3(0, 2.2, 10);
  const camLook = new Vector3(0, 1.1, 5);
  const camGoal = new Vector3();
  const lookGoal = new Vector3();
  let shake = 0;
  let portrait = false;

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.9;
    camera.fov = portrait ? 58 : 42;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const findNear = () => {
    if (warp || flights.length) return null;
    const padAt = where === "main" ? PAD : where === "realm" ? realm.pad : place?.pad;
    if (padAt && Math.hypot(pos.x - padAt.x, pos.z - padAt.z) < 3.2) return { station: SPECIAL.pad };
    if (where === "realm") {
      if (Math.hypot(pos.x - realm.keeper.x, pos.z - realm.keeper.z) < 3.2) return { station: SPECIAL.keeper };
      if (Math.hypot(pos.x - realm.pedestal.x, pos.z - realm.pedestal.z) < 3.4) return { station: worn ? restCard() : gauntletCard() };
      return null;
    }
    if (place) {
      const c = dusted() ? null : place.near(pos);
      return c ? { station: { n: "✦", ...c, id: `${place.id}:${c.title}:${c.text}` } } : null;
    }
    if (dusted()) return null; // the stops are dust
    let best = null;
    let bd = Infinity;
    for (const sc of screens) {
      const d = Math.hypot(pos.x - sc.at.x, pos.z - sc.at.y);
      if (d < 2.6 && d < bd) {
        best = { station: STATIONS.find((s) => s.kind === "screens"), screen: sc.project };
        bd = d;
      }
    }
    if (best) return best;
    STATIONS.forEach((s) => {
      const d = Math.hypot(pos.x - s.at[0], pos.z - s.at[1]);
      if (d < 4.2 && d < bd) {
        best = { station: s };
        bd = d;
      }
    });
    return best;
  };

  const placeAt = (i) => {
    const s = STATIONS[i];
    pos.set(s.at[0], 0, s.at[1] + 2.2);
    vel.set(0, 0, 0);
    vy = 0;
    grounded = true;
    facing = Math.PI;
    camPos.set(pos.x * 0.85, 8, pos.z + 12);
    camLook.set(pos.x, 1.1, pos.z - 2.5);
  };
  // back at the last checkpoint, safe for a moment
  const respawn = () => {
    placeAt(run.checkpoint);
    run.safeUntil = gt + 2.2;
    run.hurtUntil = 0;
  };

  // bonuses and stars when Riff reaches "Fin."
  const finish = () => {
    run.ended = true;
    const totalShards = challenge.totalShards - challenge.totalHourglasses;
    const bonuses = [];
    if (run.hits === 0) bonuses.push(["No hits", 150]);
    if (run.shards === totalShards) bonuses.push(["Every shard", 100]);
    if (run.hourglasses === challenge.totalHourglasses) bonuses.push(["All hourglasses", 100]);
    if (run.time < 150) bonuses.push(["Under 2:30", 100]);
    else if (run.time < 240) bonuses.push(["Under 4:00", 50]);
    bonuses.forEach(([, v]) => (run.score += v));
    const stars = [
      true,
      run.shards >= Math.ceil(totalShards * 0.7),
      run.hourglasses === challenge.totalHourglasses && run.hits <= 1,
    ];
    sfx.finish();
    fade("Dance");
    onEvent?.({ type: "finish", ...stats(), bonuses, stars });
  };

  const say = (e) => onEvent?.(e);

  /* ---------- the other realm, the gem worlds, the Bifrost, the Gauntlet, the snap ---------- */
  let where = "main"; // "main" (the path) | "realm" | the id of the gem whose world we are in
  let place = null; // that world, built while we are there
  let warp = null; // { t, to, where, jumped, landed }
  let worn = false;
  let wearing = 0; // the Gauntlet flying onto the hand, 1 → 0
  let snapCue = 0; // the hand is up; the snap comes when this runs out
  const gems = new Set(); // the gems set in the glove
  let metKeeper = false;
  let flights = []; // gems on their way to the glove
  let talkFocus = null; // who Riff is talking to: the camera frames the two of them
  let keeperCue = -1; // the first time in the realm, the Keeper speaks first
  let firstSnap = true; // the first snap with all six gems: Riff says it, once
  const WORN_SCALE = 0.85;
  const onPath = () => where === "main";
  const placeName = (w) => (w === "main" ? "The path" : w === "realm" ? "The Other Realm" : GEM[w].place);
  // the light of each place: warm on the path, violet in the realm, each gem world its own
  const LIGHT = {
    main: { sky: "#ffcfa0", ground: "#120804", sun: "#ffb070", fill: "#ffe2c4", hemi: 0.95, sunI: 2.1 },
    realm: { sky: "#c9b8ff", ground: "#120804", sun: "#b9a6ff", fill: "#9ad8ff", hemi: 0.95, sunI: 2.1 },
  };
  const REALM_SKY = { tex: nebula, fog: { color: "#120a20", near: 26, far: 110 }, stars: true };
  let hemiBase = 0.95;
  const lightFor = (l) => {
    hemi.color.set(l.sky);
    hemi.groundColor.set(l.ground);
    sun.color.set(l.sun);
    fill.color.set(l.fill);
    hemiBase = hemi.intensity = l.hemi;
    sun.intensity = l.sunI;
  };
  // the middle of where we are, for the camera (the path and the realm are centred on x = 0)
  const midX = () => (place ? ANCHOR.x : 0);
  // leave where we are, and be somewhere else (a gem world is built on the way in)
  let awayHidden = []; // the path's things, put out of sight while Riff is in another world
  const arriveIn = (to) => {
    if (to === where) return;
    if (place) {
      snaps.away.reset();
      place.dispose();
      place = null;
    }
    // off the path, nothing of the path is drawn (it lies far behind, but the camera still saw part
    // of it): fewer things to draw each frame in the realm and the gem worlds; back, all returns
    if (where === "main" && to !== "main") {
      awayHidden = mainTargets().filter((o) => o.visible);
      awayHidden.forEach((o) => (o.visible = false));
    } else if (to === "main") {
      awayHidden.forEach((o) => (o.visible = true));
      awayHidden = [];
    }
    where = to;
    if (to === "main") {
      scenery.setSky(null);
      lightFor(LIGHT.main);
    } else if (to === "realm") {
      scenery.setSky(REALM_SKY);
      lightFor(LIGHT.realm);
    } else {
      place = buildPlace(to, { scene, mats, bifrost, glow, small }, gems.has(to));
      scenery.setSky({ tex: place.sky, fog: place.fog, stars: place.stars });
      lightFor(place.light);
    }
  };
  const gPos = new Vector3();
  const gQuat = new Quaternion();
  const snapHere = () => (where === "main" ? snaps.main : where === "realm" ? snaps.realm : snaps.away);
  const dusted = () => snapHere().state !== "whole";
  // what a snap on the path turns to dust: everything but the land, the sky, the bridge,
  // Riff, the Gauntlet and the other realm
  const mainTargets = () => {
    const keep = new Set([
      ...scenery.keep,
      ...bifrost.keep,
      realm.group,
      realm.gauntlet.group,
      player,
      shadowBlob,
      snaps.main.points,
      snaps.realm.points,
      snaps.away.points,
      ...flights.map((f) => f.mesh),
    ]);
    return scene.children.filter((o) => !keep.has(o) && !o.isLight);
  };
  const SPECIAL = {
    pad: {
      id: "bifrost",
      n: "✦",
      title: "The Bifrost",
      text: "A bridge of rainbow light. Step on, and choose where it takes you.",
      actionLabel: "Choose where",
      action: "travel",
    },
    keeper: {
      id: "keeper",
      n: "✦",
      title: "The Keeper",
      text: "As old as the realm. He knows where the gems went.",
      actionLabel: "Talk to him",
      action: "talk",
      talk: "keeper",
    },
  };
  const gauntletCard = () => ({
    id: `gauntlet:${gems.size}`,
    n: "✦",
    title: "The Gauntlet",
    text: gems.size
      ? `${gems.size} of its six gems are set. Put it on, and bring the rest home.`
      : "A gold glove with six empty settings. Put it on, then bring the gems home.",
    actionLabel: "Wear it",
    action: "wear",
  });
  const restCard = () => ({
    id: `gauntlet-rest:${gems.size}`,
    n: "✦",
    title: "The Gauntlet",
    text: gems.size === 6 ? "All six gems are set. Snap with F, or leave the glove here." : "Its pedestal. Leave the glove here, or keep it on and find the gems.",
    actionLabel: "Put it back",
    action: "unwear",
  });
  // a beam comes down, lifts Riff away and sets him down at `to`, in `toWhere`
  const startWarp = (to, toWhere) => {
    if (warp || mode !== "play" || snapCue > 0 || flights.length) return false;
    warp = { t: 0, to: to.clone(), where: toWhere, jumped: false, landed: false };
    bifrost.strike(pos);
    sfx.bifrost();
    fade("Jump", { once: true });
    say({ type: "warp", phase: "start", to: toWhere });
    return true;
  };
  // a talk: the world holds still, and the camera frames Riff and whoever he talks to
  const startTalk = (id) => {
    if (mode !== "play" || warp) return false;
    if (id === "keeper") talkFocus = new Vector3(realm.keeper.x, 2.2, realm.keeper.z);
    else if (id === "ferryman" && place?.speaker) talkFocus = place.speaker().clone();
    else return false;
    say({ type: "talk", id, q: { worn, gems: [...gems], metKeeper } });
    return true;
  };
  // a gem leaves its place and flies to the glove
  const collect = ({ id, mesh, gem }) => {
    if (gems.has(id) || flights.some((f) => f.id === id)) return;
    mesh.updateWorldMatrix(true, false);
    scene.attach(mesh);
    flights.push({ id, mesh, gem, from: mesh.position.clone(), t: 0 });
    sfx.gem();
  };
  const nowhere = new Vector3(1e6, 0, 1e6);

  let raf = 0;
  let tickAt = 0;
  let pushAt = 0;
  const step = () => {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, clock.getDelta());
    if (document.hidden) return;
    const rt = clock.elapsedTime; // real time, for what only looks alive
    const playing = mode === "play";
    if (mode === "play" || mode === "intro") gt += dt;
    if (playing && run.started && !run.ended) run.time += dt;

    // the Bifrost: up the beam, across, and down at the other end
    if (warp) {
      warp.t += dt;
      if (!warp.jumped) {
        const k = Math.min(1, warp.t / 0.65);
        pos.y = k * k * 4.5;
        facing += dt * 14 * k;
        if (warp.t >= 0.65) {
          warp.jumped = true;
          arriveIn(warp.where);
          pos.set(warp.to.x, 4.5, warp.to.z);
          vel.set(0, 0, 0);
          camPos.set(midX() + (pos.x - midX()) * 0.85, 7.6, pos.z + 11.5);
          camLook.set(midX() + (pos.x - midX()) * 0.92, 1.1, pos.z - 2.5);
          bifrost.strike(pos);
          say({ type: "warp", phase: "flash", to: where });
        }
      } else {
        const k = Math.min(1, (warp.t - 0.65) / 0.5);
        pos.y = 4.5 * (1 - k) * (1 - k);
        if (k >= 1 && !warp.landed) {
          warp.landed = true;
          pos.y = 0;
          vy = 0;
          grounded = true;
          facing = Math.PI;
          bifrost.glyph(pos);
          bifrost.release();
          run.safeUntil = gt + 1.2;
          say({ type: "warp", phase: "arrive", to: where, name: placeName(where), task: place?.taskText ?? null });
          if (where === "realm" && !metKeeper) keeperCue = gt + 0.9;
        }
        if (warp.t > 1.25) warp = null;
      }
    }
    const warping = Boolean(warp);

    // move: keys or stick, in screen directions (up the screen is −z)
    let ix = 0;
    let iz = 0;
    if (playing && !warping) {
      ix = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0) + stick.x;
      iz = (keys.has("b") ? 1 : 0) - (keys.has("f") ? 1 : 0) - stick.y;
      const mag = Math.min(1, Math.hypot(ix, iz));
      if (mag > 0.01) {
        const k = mag / Math.hypot(ix, iz);
        ix *= k;
        iz *= k;
      }
    }
    const boosting = gt < run.boostUntil;
    const running = keys.has("run") || Math.hypot(stick.x, stick.y) > 0.92;
    const speed = (running ? 7.2 : 3.6) * (boosting ? 1.65 : 1);
    const hurt = gt < run.hurtUntil;
    const accel = 1 - Math.exp(-dt * (grounded ? (hurt ? 3 : place?.slippery ? 1.4 : 12) : 3)); // ice: Riff slides
    vel.x += (ix * speed - vel.x) * accel;
    vel.z += (iz * speed - vel.z) * accel;
    if (!playing) vel.multiplyScalar(Math.exp(-dt * 10));
    // in a talk, Riff walks up to whoever he is talking to
    let approaching = false;
    if (mode === "talk" && talkFocus && !warping) {
      const dx = talkFocus.x - pos.x;
      const dz = talkFocus.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 3.3) {
        approaching = true;
        const sp = Math.min(3.6, (d - 3.3) * 4);
        vel.x = (dx / d) * sp;
        vel.z = (dz / d) * sp;
      }
    }
    if (warping) vel.set(0, 0, 0);
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;

    if (jumpQueued && grounded && playing && !warping) {
      vy = 7.5;
      grounded = false;
      fade("Jump", { once: true });
      sfx.jump();
    }
    jumpQueued = false;
    if (!warping) {
      vy -= 22 * dt;
      pos.y += vy * dt;
    }
    if (!warping && pos.y <= 0) {
      pos.y = 0;
      vy = 0;
      if (!grounded) {
        grounded = true;
        if (oneShot === "Jump") oneShot = null;
      }
    }

    // the world's solid things, then the crates (which you push); dust is not solid
    const solid = !dusted() && !warping;
    for (const c of solid ? (place ? place.solids : colliders) : []) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + 0.4;
      if (d < min && d > 1e-5) {
        pos.x += (dx / d) * (min - d);
        pos.z += (dz / d) * (min - d);
      }
    }
    for (const c of solid && onPath() ? crates : []) {
      const dx = c.x - pos.x;
      const dz = c.z - pos.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + 0.42;
      if (d < min && d > 1e-5 && pos.y < 0.9) {
        const nx = dx / d;
        const nz = dz / d;
        const push = Math.max(0, vel.x * nx + vel.z * nz);
        c.vx += nx * (push * 1.1 + 1.2);
        c.vz += nz * (push * 1.1 + 1.2);
        c.spin += (vel.x * nz - vel.z * nx) * 0.6;
        c.x += nx * (min - d) * 0.7;
        c.z += nz * (min - d) * 0.7;
        pos.x -= nx * (min - d) * 0.3;
        pos.z -= nz * (min - d) * 0.3;
        if (push > 1 && rt - pushAt > 0.25) {
          pushAt = rt;
          sfx.push();
        }
      }
    }
    for (let i = 0; i < crates.length; i++) {
      const a = crates[i];
      for (let j = i + 1; j < crates.length; j++) {
        const b = crates[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const min = a.r + b.r;
        if (d < min && d > 1e-5) {
          const nx = dx / d;
          const nz = dz / d;
          const o = (min - d) / 2;
          a.x -= nx * o;
          a.z -= nz * o;
          b.x += nx * o;
          b.z += nz * o;
          const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
          if (rel < 0) {
            a.vx += nx * rel * 0.9;
            a.vz += nz * rel * 0.9;
            b.vx -= nx * rel * 0.9;
            b.vz -= nz * rel * 0.9;
          }
        }
      }
    }
    for (const c of crates) {
      for (const s of colliders) {
        const dx = c.x - s.x;
        const dz = c.z - s.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + s.r;
        if (d < min && d > 1e-5) {
          c.x += (dx / d) * (min - d);
          c.z += (dz / d) * (min - d);
          const vn = c.vx * (dx / d) + c.vz * (dz / d);
          if (vn < 0) {
            c.vx -= 1.6 * vn * (dx / d);
            c.vz -= 1.6 * vn * (dz / d);
          }
        }
      }
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      const fr = Math.exp(-dt * 2.6);
      c.vx *= fr;
      c.vz *= fr;
      c.spin *= Math.exp(-dt * 3);
      c.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, c.x));
      c.z = Math.max(BOUNDS.zMin, Math.min(BOUNDS.zMax, c.z));
      c.mesh.position.set(c.x, 0.5, c.z);
      c.mesh.rotation.y += c.spin * dt;
    }
    if (warping) {
      // the beam holds you
    } else if (place) {
      place.clamp(pos); // the gem world's ground
    } else if (where === "realm") {
      // the island's edge
      const dx = pos.x - REALM.x;
      const dz = pos.z - REALM.z;
      const d = Math.hypot(dx, dz);
      if (d > REALM.r) {
        pos.x = REALM.x + (dx / d) * REALM.r;
        pos.z = REALM.z + (dz / d) * REALM.r;
      }
    } else {
      pos.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, pos.x));
      pos.z = Math.max(BOUNDS.zMin, Math.min(BOUNDS.zMax, pos.z));
    }

    // shards, hourglasses, pads and obstacles (frozen while paused or on stage)
    if ((mode === "play" || mode === "intro") && onPath() && snaps.main.state === "whole" && !warping) {
      const events = challenge.update(gt, camera, pos);
      const scoring = playing && run.started && !run.ended;
      for (const e of events) {
        if (e.type === "shard" && scoring) {
          if (e.bonus) {
            run.hourglasses++;
            run.score += e.value;
            sfx.bonus();
            say({ type: "hourglass", value: e.value, n: run.hourglasses, of: challenge.totalHourglasses });
          } else {
            run.combo = gt - run.comboAt < COMBO_WINDOW ? Math.min(5, run.combo + 1) : 1;
            run.comboAt = gt;
            run.bestCombo = Math.max(run.bestCombo, run.combo);
            const value = e.value * run.combo;
            run.shards++;
            run.score += value;
            if (run.combo > 1) sfx.combo(run.combo);
            else sfx.coin();
            say({ type: "shard", value, combo: run.combo, high: e.high });
          }
        } else if (e.type === "boost" && playing) {
          run.boostUntil = gt + 1.6;
          vel.x += e.dx * 4;
          vel.z += e.dz * 4;
          sfx.boost();
          say({ type: "boost" });
        } else if (e.type === "hit" && scoring && !hurt && gt > run.safeUntil) {
          run.hurtUntil = gt + 1.4;
          run.hearts--;
          run.hits++;
          run.combo = 0;
          vel.set(e.dx * 7.5, 0, e.dz * 7.5);
          vy = 4.5;
          grounded = false;
          shake = 0.35;
          sfx.hit();
          if (run.hearts <= 0) {
            run.hearts = HEARTS;
            run.score = Math.max(0, run.score - 50);
            say({ type: "down" });
            respawn();
          } else say({ type: "hit", hearts: run.hearts });
        }
      }
      if (run.combo > 0 && gt - run.comboAt > COMBO_WINDOW) run.combo = 0;
    }
    // the blink while hurt or just back
    player.visible = !(gt < run.hurtUntil || gt < run.safeUntil) || Math.floor(rt * 14) % 2 === 0;

    // the time realm: its doors, and the clock ticking when you're near
    if (timeZone) {
      for (const e of timeZone.update(rt, camera, pos)) {
        if (!playing || !onPath() || dusted()) continue;
        sfx.door();
        say(e);
      }
      if (playing && onPath() && timeZone.near(pos) && rt - tickAt > 1) {
        tickAt = rt;
        sfx.tick();
      }
    }
    props.update(rt, camera);
    realm.update(rt, camera, worn || wearing > 0, where === "realm" ? pos : null);
    bifrost.update(dt, rt);
    if (place) {
      for (const e of place.update(dt, rt, camera, playing && !warping ? pos : nowhere)) {
        if (e.type === "gem") collect(e);
        else if (e.type === "talk") startTalk(e.id);
        else if (e.type === "thunder") sfx.thunder();
        else if (e.type === "tone") sfx.combo(e.n + 2);
        else {
          if (e.type === "rune") sfx.rune(e.n === e.of);
          else if (e.type === "carry") sfx.rune(false);
          else if (e.type === "free") sfx.free();
          else if (e.type === "illusion" || e.type === "wrong" || e.type === "out") {
            sfx.illusion();
            shake = e.type === "out" ? 0.1 : 0.25;
          }
          say(e);
        }
      }
      hemi.intensity = hemiBase + place.flash * 2.4;
    }
    // the Keeper speaks first, the first time
    if (keeperCue > 0 && playing && gt > keeperCue) {
      keeperCue = -1;
      startTalk("keeper");
    }
    for (const [where, sn] of Object.entries(snaps)) {
      const r = sn.update(dt);
      if (r) say({ type: "snap", phase: r, where });
    }
    if (snapCue > 0) {
      snapCue -= dt;
      if (snapCue <= 0) {
        const sn = snapHere();
        if (sn.snap(where === "realm" ? realm.dust : place ? place.dust : mainTargets(), pos.clone())) {
          sfx.snap();
          shake = 0.5;
          say({ type: "snap", phase: "snap", where });
        }
      }
    }

    // face where you go; on stage, face the camera; wave when left alone, dance after a while
    const v = Math.hypot(vel.x, vel.z);
    let target = null;
    if ((mode === "talk" || mode === "cine") && talkFocus) target = Math.atan2(talkFocus.x - pos.x, talkFocus.z - pos.z);
    else if (mode === "talk") target = null;
    else if (!playing) target = 0;
    else if (v > 0.3 && !hurt && !warping) target = Math.atan2(vel.x, vel.z);
    if (target !== null) {
      let d = target - facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      facing += d * (1 - Math.exp(-dt * (playing ? 12 : 5)));
    }
    player.position.copy(pos);
    player.rotation.y = facing;
    shadowBlob.position.set(pos.x, 0.03, pos.z);
    shadowBlob.material.opacity = 0.5 / (1 + pos.y);
    if (grounded && oneShot !== "Jump" && !warping) {
      if (v > 0.3 && (playing || approaching)) {
        idleFor = 0;
        if (oneShot) oneShot = null;
        fade(v > 5 ? "Running" : "Walking");
        current.timeScale = v > 5 ? v / 7 : Math.max(0.6, v / 3.6);
      } else if (!oneShot) {
        idleFor += dt;
        if (mode === "talk" || mode === "cine") idleFor = 0;
        if (run.ended && mode === "show") fade("Dance");
        else if (idleFor > 16) fade("Dance");
        else fade("Idle");
        if (idleFor > 7 && idleFor - dt <= 7) fade("Wave", { once: true });
      }
    }
    if (mode !== "pause") mixer.update(dt);
    if ((worn || wearing > 0) && palm) {
      player.updateWorldMatrix(true, true);
      palm.getWorldPosition(gPos);
      palm.getWorldQuaternion(gQuat);
      const g = realm.gauntlet.group;
      if (wearing > 0) {
        // flying from the pedestal onto the hand
        wearing = Math.max(0, wearing - dt * 2.2);
        const k = 1 - wearing;
        const e = k * k * (3 - 2 * k);
        g.position.set(realm.pedestal.x, 2.55, realm.pedestal.z).lerp(gPos, e);
        g.quaternion.slerp(gQuat, e);
        g.scale.setScalar(2.4 + (WORN_SCALE - 2.4) * e);
        if (!wearing) {
          worn = true;
          say({ type: "gauntlet", worn: true });
        }
      } else {
        g.position.copy(gPos);
        g.quaternion.copy(gQuat);
        g.scale.setScalar(WORN_SCALE);
      }
      g.visible = player.visible;
    }
    if (flights.length) {
      const landed = [];
      for (const f of flights) {
        f.t = Math.min(1, f.t + dt / 0.95);
        const e = f.t * f.t * (3 - 2 * f.t);
        const to = worn && palm ? gPos : new Vector3(pos.x, pos.y + 1.2, pos.z);
        f.mesh.position.lerpVectors(f.from, to, e);
        f.mesh.position.y += Math.sin(e * Math.PI) * 1.6;
        f.mesh.scale.setScalar(1 - e * 0.8);
        f.gem.spin(rt * 2);
        if (f.t >= 1) landed.push(f);
      }
      for (const f of landed) {
        scene.remove(f.mesh);
        f.gem.dispose();
        gems.add(f.id);
        realm.gauntlet.set(f.id);
        sfx.set(gems.size);
        shake = 0.2;
        say({ type: "gem", id: f.id, n: gems.size });
        if (gems.size === 5 && !gems.has("soul")) say({ type: "five" });
        else if (gems.size === 6) say({ type: "complete" });
      }
      flights = flights.filter((f) => f.t < 1);
    }

    // the camera: behind and above while you play; in front of Riff on his stage
    if (playing || (mode === "talk" && !talkFocus)) {
      const back = portrait ? 14.5 : 11.5;
      const up = portrait ? 10 : 7.6;
      const mx = midX();
      camGoal.set(mx + (pos.x - mx) * (portrait ? 0.95 : 0.85), up + pos.y * 0.3, pos.z + back);
      lookGoal.set(mx + (pos.x - mx) * 0.92, 1.1, pos.z - (portrait ? 4 : 2.5));
    } else if ((mode === "talk" || mode === "cine") && talkFocus) {
      // from the side of the two of them, on the camera's side
      const dx = talkFocus.x - pos.x;
      const dz = talkFocus.z - pos.z;
      const L = Math.hypot(dx, dz) || 1;
      let sx = -dz / L;
      let sz = dx / L;
      if (sz < 0) {
        sx = -sx;
        sz = -sz;
      }
      const back = Math.max(portrait ? 10.5 : 5.6, L * (portrait ? 3 : 1.3)); // a tall screen is narrow: stand further off
      camGoal.set((pos.x + talkFocus.x) / 2 + sx * back, 2.5, (pos.z + talkFocus.z) / 2 + sz * back);
      lookGoal.set((pos.x + talkFocus.x) / 2, 1.5, (pos.z + talkFocus.z) / 2);
    } else if (mode === "cine") {
      // the big moment: low, in front of Riff
      camGoal.set(pos.x + 0.5, 1.5, pos.z + (portrait ? 6.2 : 4.4));
      lookGoal.set(pos.x, 1.45, pos.z);
    } else if (mode !== "pause") {
      // landscape: Riff on the left, the panel on the right; portrait: Riff up top
      if (portrait) {
        camGoal.set(pos.x, 2.6, pos.z + 7.4);
        lookGoal.set(pos.x, 0.05, pos.z);
      } else {
        camGoal.set(pos.x + 0.4, 1.9, pos.z + 5.6);
        lookGoal.set(pos.x + 1.75, 1.15, pos.z);
      }
    }
    if (mode !== "pause") {
      const k = playing ? 4 : 2.2;
      camPos.lerp(camGoal, 1 - Math.exp(-dt * k));
      camLook.lerp(lookGoal, 1 - Math.exp(-dt * (playing ? 6 : 2.6)));
    }
    camera.position.copy(camPos);
    if (shake > 0) {
      shake = Math.max(0, shake - dt);
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
    }
    camera.lookAt(camLook);
    // the key light comes from ahead and above, so shadows fall toward you; a soft fill behind
    sun.position.set(pos.x - 6, 13, pos.z - 9);
    sun.target.position.set(pos.x, 0, pos.z - 1);
    fill.position.set(pos.x + 5, 9, pos.z + 12);
    fill.target.position.set(pos.x, 0, pos.z - 2);
    scenery.update(camera, rt);

    // the stops: rings breathe; a stop reached for the first time is a checkpoint (+25)
    rings.forEach((r, i) => {
      const s = STATIONS[i];
      const d = Math.hypot(pos.x - s.at[0], pos.z - s.at[1]);
      const here = d < 4.2;
      r.material.opacity = here ? 0.95 : run.visited.has(i) ? 0.3 : 0.45 + 0.15 * Math.sin(rt * 2 + i);
      r.scale.setScalar(here ? 1.08 + 0.04 * Math.sin(rt * 5) : 1);
      if (!playing || d >= 2 || !onPath() || warping || snaps.main.state !== "whole") return;
      if (!run.visited.has(i)) {
        run.visited.add(i);
        run.checkpoint = Math.max(run.checkpoint, i);
        if (!run.ended) {
          run.score += 25;
          sfx.checkpoint();
          say({ type: "checkpoint", n: s.n, title: s.title });
        }
        if (s.kind === "finale" && !run.ended) finish();
      } else run.checkpoint = Math.max(run.checkpoint, i);
    });
    const n = playing ? findNear() : null;
    const key = n ? `${n.station.id}:${n.screen?.title ?? ""}` : "";
    if (key !== (near?.key ?? "")) {
      near = n ? { ...n, key } : null;
      onNear?.(near);
    }

    // project screens play while you are close (on phones, only the nearest one)
    let nearest = null;
    let nd = Infinity;
    screens.forEach((sc) => {
      const d = Math.hypot(pos.x - sc.at.x, pos.z - sc.at.y);
      if (d < nd) {
        nd = d;
        nearest = sc;
      }
    });
    for (const sc of screens) {
      const d = Math.hypot(pos.x - sc.at.x, pos.z - sc.at.y);
      const on = d < 16 && (!small || sc === nearest) && mode !== "pause";
      if (on && !sc.playing) {
        sc.playing = true;
        sc.mesh.material.map = sc.tex;
        sc.mesh.material.color.set("#fff");
        sc.mesh.material.needsUpdate = true;
        sc.video.play().catch(() => {});
      } else if (!on && sc.playing) {
        sc.playing = false;
        sc.video.pause();
      }
    }

    if (rt - statsAt > 0.1) {
      statsAt = rt;
      onStats?.(stats());
    }
    renderer.render(scene, camera);
  };
  camera.position.copy(camPos);
  fade("Wave", { once: true });
  step();
  onProgress?.(1);

  const api = {
    /** where each stop sits along the path, 0 – 1 (for the route bar) */
    stopsU: STATIONS.map((s) => pathU(s.at[0], s.at[1])),
    setStick(x, y) {
      stick.set(x, y);
    },
    jump() {
      if (mode === "play") jumpQueued = true;
    },
    emote(name = "ThumbsUp") {
      if (grounded) fade(name, { once: true });
    },
    /** "intro" | "play" | "pause" | "show" */
    setMode(m) {
      if (m === mode) return;
      mode = m;
      if (m === "play") talkFocus = null;
      keys.clear();
      stick.set(0, 0);
      if (m !== "play") {
        near = null;
        onNear?.(null);
      }
    },
    /** the countdown is over: the run (and its clock) starts */
    start() {
      mode = "play";
      run.started = true;
      idleFor = 0;
    },
    /** the Bifrost to a stop you have already reached */
    teleport(i) {
      if (mode !== "play" || !run.visited.has(i)) return false;
      const s = STATIONS[i];
      return startWarp(new Vector3(s.at[0], 0, s.at[1] + 2.2), "main");
    },
    /** where the Bifrost can go from here: the path, the realm, and the worlds of the gems */
    destinations() {
      const list = [
        { id: "main", name: "The path", sub: "Back where the walk began", open: true },
        { id: "realm", name: "The Other Realm", sub: metKeeper ? "The Keeper and the Gauntlet" : "Start here", open: true },
        ...GEMS.map((g) => ({
          id: g.id,
          name: g.place,
          sub: gems.has(g.id) ? `${g.name} gem · on the glove` : `${g.name} gem`,
          color: g.color,
          done: gems.has(g.id),
          open: worn && (g.id !== "soul" || gems.size >= 5),
          why: !worn ? "Wear the Gauntlet first" : "Set the other five first",
        })),
      ];
      return list.map((d) => ({ ...d, here: d.id === where }));
    },
    /** ride the Bifrost to one of the destinations */
    travel(id) {
      const d = api.destinations().find((x) => x.id === id);
      if (!d || !d.open || d.here) return false;
      const to = id === "main" ? new Vector3(PAD.x, 0, PAD.z) : id === "realm" ? new Vector3(realm.pad.x, 0, realm.pad.z) : new Vector3(ANCHOR.x, 0, ANCHOR.z + PAD_Z);
      return startWarp(to, id);
    },
    /** talk to the Keeper, or the Ferryman */
    talk(id) {
      return startTalk(id);
    },
    /** a talk is over; `result` is what it came to */
    endTalk(result) {
      if (result === "keeper-done") metKeeper = true;
      if (result === "sacrifice" && place?.sacrifice && patch) {
        patch.on = true;
        place.sacrifice();
        sfx.sacrifice();
        shake = 0.45;
        fade("Yes", { once: true });
        say({ type: "sacrifice" });
        return "cine";
      }
      talkFocus = null;
      return null;
    },
    /** put the Gauntlet on (at its pedestal) */
    wear() {
      if (where !== "realm" || worn || wearing > 0 || mode !== "play") return false;
      wearing = 1;
      sfx.wear();
      fade("ThumbsUp", { once: true });
      return true;
    },
    /** leave it on its pedestal */
    unwear() {
      if (!worn || snapCue > 0) return false;
      worn = false;
      sfx.wear();
      say({ type: "gauntlet", worn: false });
      return true;
    },
    /** with the Gauntlet on: snap (everything here turns to dust), or snap again to undo it */
    snap() {
      if (!worn || gems.size < 6 || warp || mode !== "play" || snapCue > 0) return false;
      const sn = snapHere();
      if (sn.state === "whole") {
        if (firstSnap) {
          // the first time: the fist goes up, he says it, and then he snaps
          firstSnap = false;
          snapCue = 2.5;
          fade("Punch", { once: true });
          shake = 0.3;
          say({ type: "mighty" });
          return true;
        }
        snapCue = 0.6;
        fade("Wave", { once: true });
        say({ type: "snap", phase: "raise" });
        return true;
      }
      if (sn.undo()) {
        sfx.unsnap();
        say({ type: "snap", phase: "undo", where });
        return true;
      }
      return false;
    },
    restart() {
      // a new run on the path; the gems found stay on the glove
      snaps.main.reset();
      snaps.realm.reset();
      warp = null;
      snapCue = 0;
      if (wearing > 0) {
        wearing = 0;
        worn = true;
      }
      flights.forEach((f) => {
        scene.remove(f.mesh);
        f.gem.dispose();
      });
      flights = [];
      talkFocus = null;
      keeperCue = -1;
      bifrost.release();
      arriveIn("main");
      challenge.reset();
      crates.forEach((c) => {
        [c.x, c.z] = c.home;
        c.vx = c.vz = c.spin = 0;
      });
      Object.assign(run, fresh());
      mode = "intro";
      keys.clear();
      stick.set(0, 0);
      pos.copy(START);
      vel.set(0, 0, 0);
      vy = 0;
      grounded = true;
      oneShot = null;
      facing = 0;
      fade("Wave", { once: true });
      onStats?.(stats());
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
      screens.forEach((sc) => {
        sc.video.pause();
        sc.video.removeAttribute("src");
        sc.video.load();
        sc.tex.dispose();
      });
      mixer.stopAllAction();
      timeZone?.dispose();
      scenery.dispose();
      place?.dispose();
      flights.forEach((f) => f.gem.dispose());
      patch?.dispose();
      bifrost.dispose();
      realm.dispose();
      snaps.main.dispose();
      snaps.realm.dispose();
      snaps.away.dispose();
      nebula.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        ms.forEach((m) => {
          m.map?.dispose();
          m.dispose();
        });
      });
      renderer.dispose();
    },
  };
  // in development only: what an automated play-through needs (GameMode exposes it)
  if (import.meta.env.DEV) {
    api.debug = {
      pos,
      path: pathPoints,
      /** set gems without the walk (testing) */
      give(ids) {
        ids.forEach((id) => {
          gems.add(id);
          realm.gauntlet.set(id);
        });
      },
      wear() {
        worn = true;
        metKeeper = true;
      },
      /** what the place lets a test see (the Mind plates' order) */
      placeInfo: () => place?.debug ?? null,
      /** where the gem of this place is, in the world (or null) */
      gemAt() {
        const g = place?.gemObj?.group;
        return g && g.parent === place.group ? g.getWorldPosition(new Vector3()) : null;
      },
    };
  }
  return api;
}
