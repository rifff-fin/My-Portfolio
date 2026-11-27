import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Clock,
  Color,
  DirectionalLight,
  DodecahedronGeometry,
  HemisphereLight,
  LoopOnce,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import { makeRiff } from "./riffModel";
import { BACKDROPS, TALL_QUERY } from "./backdrop";


const FOV = 30;
const RIFF_H = 1.55; // Riff's height in the scene

const glowTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,150,70,1)");
  grad.addColorStop(0.35, "rgba(255,110,30,0.45)");
  grad.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};

/**
 * The welcome screen's stage, drawn over the backdrop picture: Riff on a dark low-poly rock on
 * the hilltop, lit from behind by the same orange glow as the picture (a strong rim, a dim
 * warm fill from the front), an orbit of light around him and a few embers rising. He waves
 * hello, then idles; his head follows the pointer; the buttons set his mood.
 */
export async function createGateScene(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);

  // light that matches the picture: the glow is behind and below him, the night in front
  scene.add(new HemisphereLight(new Color("#6a3c22"), new Color("#050302"), 1.0));
  const fill = new DirectionalLight(new Color("#ffd8b8"), 1.8);
  fill.position.set(1.5, 2.5, 6);
  const rimL = new PointLight(new Color("#ff6a14"), 70, 9, 1.6);
  const rimR = new PointLight(new Color("#ff8a3d"), 50, 9, 1.6);
  const under = new PointLight(new Color("#ff5a10"), 8, 5, 1.6);
  scene.add(fill, rimL, rimR, under);

  // the rock: a low-poly boulder, dark, fading to black where it meets the hill
  const rockGeo = new DodecahedronGeometry(1, 1).toNonIndexed();
  const p = rockGeo.attributes.position;
  const tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const s = 1 + Math.sin(Math.round((x + y * 3 + z * 7) * 100) * 12.9898) * 0.07;
    p.setXYZ(i, x * s, y * (y < 0 ? 0.6 : 1) * s, z * s);
    const c = Math.max(0, Math.min(1, (y + 0.4) / 1.3)); // dark below, a little lighter on top
    tint[i * 3] = 0.08 + c * 0.92;
    tint[i * 3 + 1] = 0.07 + c * 0.75;
    tint[i * 3 + 2] = 0.06 + c * 0.6;
  }
  rockGeo.setAttribute("color", new BufferAttribute(tint, 3));
  rockGeo.computeVertexNormals();
  const rock = new Mesh(rockGeo, new MeshStandardMaterial({ color: "#2a1d16", vertexColors: true, roughness: 1, metalness: 0, flatShading: true }));
  rock.scale.set(1.1, 0.4, 0.8);
  scene.add(rock);
  // a soft shadow round its foot, so it sits in the hill rather than on the picture
  const seatTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(5,3,2,0.9)");
    grad.addColorStop(0.6, "rgba(5,3,2,0.5)");
    grad.addColorStop(1, "rgba(5,3,2,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  })();
  const seat = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: seatTex, transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(seat);

  // a soft glow behind him, like the picture's, so he stands in it
  const glowTex = glowTexture();
  const halo = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  scene.add(halo);

  // the orbit of light, with a spark running round it
  const ring = new Mesh(
    new TorusGeometry(1.85, 0.008, 8, 220),
    new MeshBasicMaterial({ color: "#ff8a3d", transparent: true, opacity: 0.9, toneMapped: false })
  );
  ring.rotation.order = "ZXY"; // lay it nearly flat, then tilt it up to the right
  ring.rotation.set(1.36, 0, 0.26);
  const spark = new Mesh(new SphereGeometry(0.035, 12, 8), new MeshBasicMaterial({ color: "#fff0d6", toneMapped: false }));
  const sparkGlow = new Mesh(
    new PlaneGeometry(0.5, 0.5),
    new MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  ring.add(spark);
  scene.add(ring, sparkGlow);

  // embers drifting up out of the glow
  const EMBERS = 70;
  const ember = new Float32Array(EMBERS * 3);
  const emberSeed = Array.from({ length: EMBERS }, (_, i) => ({ x: (Math.sin(i * 91.7) * 0.5 + 0.5) * 2 - 1, s: 0.15 + ((i * 37) % 11) / 30, o: (i * 0.137) % 1 }));
  const emberGeo = new BufferGeometry();
  emberGeo.setAttribute("position", new BufferAttribute(ember, 3));
  const embers = new Points(
    emberGeo,
    new PointsMaterial({ color: "#ffa25a", size: 0.035, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  scene.add(embers);

  const riff = await makeRiff();
  const k = RIFF_H / (riff.height || 1);
  riff.scene.scale.setScalar(k);
  scene.add(riff.scene);

  // put the rock on the picture's hilltop and size Riff for the screen; `room` is where the
  // welcome text ends (px from the top), so he never stands in front of it
  const base = { y: 0 };
  let room = 0;
  const layout = () => {
    const W = canvas.clientWidth || 1;
    const H = canvas.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const tall = window.matchMedia(TALL_QUERY).matches;
    const bd = tall ? BACKDROPS.tall : BACKDROPS.wide;
    const scale = Math.max(W / bd.w, H / bd.h);
    const ridgePx = H - (bd.h - bd.ridge) * scale;
    // Riff's height on screen: a third of it on wide screens, less on phones
    let robotPx = Math.min(H * (tall ? 0.25 : 0.31), W * (tall ? 0.42 : 0.3));
    if (room) robotPx = Math.max(H * 0.14, Math.min(robotPx, (ridgePx - room - 28) / 1.12));
    const tanHalf = Math.tan(MathUtils.degToRad(FOV / 2));
    const D = (RIFF_H * H) / (2 * tanHalf * robotPx);
    camera.position.set(0, 0, D);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // his feet stand a little above the ridge, on top of the rock
    const feetPx = ridgePx - robotPx * 0.12;
    const ndcY = 1 - (2 * feetPx) / H;
    base.y = ndcY * D * tanHalf;
    riff.scene.position.y = base.y - riff.ground * k;
    rock.position.set(0, base.y - 0.38, -0.05);
    seat.position.set(0, base.y - 0.62, -0.35);
    seat.scale.set(4.2, 1.2, 1);
    ring.scale.setScalar(tall ? 0.7 : 1);
    halo.position.set(0, base.y + 0.55, -0.9);
    halo.scale.setScalar(3.2);
    ring.position.set(0, base.y + 0.85, 0);
    rimL.position.set(-1.6, base.y + 1.4, -1.6);
    rimR.position.set(1.7, base.y + 0.9, -1.4);
    under.position.set(0, base.y - 0.1, -1.2);
  };
  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);

  const mixer = new AnimationMixer(riff.scene);
  const act = (name) => mixer.clipAction(riff.clips[name]);
  let current = act("Idle").play();
  let mood = "idle";

  const play = (name, { once = false, back = "Idle" } = {}) => {
    const next = act(name);
    next.reset();
    if (once) {
      next.setLoop(LoopOnce, 1);
      next.clampWhenFinished = true;
    }
    next.play();
    if (current !== next) current.crossFadeTo(next, 0.3, false);
    current = next;
    if (once) {
      const onDone = (e) => {
        if (e.action !== next) return;
        mixer.removeEventListener("finished", onDone);
        if (current === next) play(back);
      };
      mixer.addEventListener("finished", onDone);
    }
  };
  play("Wave", { once: true });

  // the head turns toward the pointer
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const setPointer = (nx, ny) => {
    look.tx = Math.max(-1, Math.min(1, nx));
    look.ty = Math.max(-1, Math.min(1, ny));
  };

  const setMood = (m) => {
    if (m === mood) return;
    mood = m;
    if (m === "game") play("ThumbsUp", { once: true, back: "Idle" });
    else if (m === "site") play("Wave", { once: true });
    else if (m === "go-game") play("Running");
    else if (m === "go-site") play("Yes", { once: true });
  };

  const clock = new Clock();
  // the head's animated pose; the look is added on top of it each frame. Idle has no track
  // for the head bone, so without putting the pose back first the turns would add up (a spin).
  const headPose = riff.head ? riff.head.quaternion.clone() : null;
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (headPose) riff.head.quaternion.copy(headPose);
    mixer.update(dt);
    if (headPose) headPose.copy(riff.head.quaternion);
    look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 6));
    look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 6));
    if (riff.head) {
      riff.head.rotateY(look.x * 0.5);
      riff.head.rotateX(-look.y * 0.25);
    }
    riff.scene.rotation.y += (look.x * 0.35 - riff.scene.rotation.y) * (1 - Math.exp(-dt * 2));

    // the spark runs round the orbit; the glow breathes; embers rise and fade
    const ta = t * 0.6;
    spark.position.set(Math.cos(ta) * 1.85, Math.sin(ta) * 1.85, 0);
    spark.getWorldPosition(sparkGlow.position);
    sparkGlow.quaternion.copy(camera.quaternion);
    ring.rotation.z = 0.26 + Math.sin(t * 0.25) * 0.04;
    halo.material.opacity = 0.5 + Math.sin(t * 1.3) * 0.06;
    for (let i = 0; i < EMBERS; i++) {
      const e = emberSeed[i];
      const life = (t * e.s * 0.25 + e.o) % 1;
      ember[i * 3] = e.x * 2.4 + Math.sin(t * 0.7 + i) * 0.15;
      ember[i * 3 + 1] = base.y - 0.4 + life * 3.2;
      ember[i * 3 + 2] = -0.6 - (i % 5) * 0.2;
    }
    emberGeo.attributes.position.needsUpdate = true;
    embers.material.opacity = 0.75;
    renderer.render(scene, camera);
  };
  loop();

  return {
    setPointer,
    setMood,
    setRoom(px) {
      room = px;
      layout();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mixer.stopAllAction();
      // only what this stage made: Riff's model is shared with the guide and the game
      [rock, seat, halo, ring, spark, sparkGlow, embers].forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      glowTex.dispose();
      seatTex.dispose();
      renderer.dispose();
    },
  };
}
