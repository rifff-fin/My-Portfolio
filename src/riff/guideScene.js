import { AnimationMixer, Clock, Color, DirectionalLight, HemisphereLight, LoopOnce, PerspectiveCamera, PointLight, Scene, SRGBColorSpace, WebGLRenderer } from "three";
import { makeRiff } from "./riffModel";

/**
 * Riff in the corner of the regular view: a small scene, drawn at about 30 frames a second.
 * He idles, waves when he has something to say, nods when you point at him, and his head
 * follows the pointer.
 */
export async function createGuideScene(canvas, { reduced = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 1.05, 5.2);
  camera.lookAt(0, 0.85, 0);
  scene.add(new HemisphereLight(new Color("#ffe9d6"), new Color("#1a1512"), 1.3));
  const key = new DirectionalLight(new Color("#fff1e0"), 2);
  key.position.set(2, 4, 4);
  const rim = new PointLight(new Color("#ff7a1b"), 14, 8);
  rim.position.set(-2, 2, -2);
  scene.add(key, rim);

  const riff = await makeRiff();
  const k = 1.7 / (riff.height || 1);
  riff.scene.scale.setScalar(k);
  riff.scene.position.y = -riff.ground * k;
  scene.add(riff.scene);
  const mixer = new AnimationMixer(riff.scene);
  const act = (n) => mixer.clipAction(riff.clips[n]);
  let current = act("Idle").play();
  const once = (name) => {
    const next = act(name);
    next.reset();
    next.setLoop(LoopOnce, 1);
    next.clampWhenFinished = true;
    next.play();
    current.crossFadeTo(next, 0.25, false);
    current = next;
  };
  mixer.addEventListener("finished", (e) => {
    if (e.action !== current) return;
    const idle = act("Idle");
    idle.reset().play();
    current.crossFadeTo(idle, 0.3, false);
    current = idle;
  });

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();

  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    look.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 500));
    look.ty = Math.max(-1, Math.min(1, ((r.top + r.height * 0.3) - e.clientY) / 500));
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const headPose = riff.head ? riff.head.quaternion.clone() : null;
  const clock = new Clock();
  let acc = 0;
  let raf = 0;
  let running = true;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!running || document.hidden) return;
    const dt = clock.getDelta();
    acc += dt;
    if (acc < 1 / 30) return;
    const step = Math.min(0.1, acc);
    acc = 0;
    if (headPose) riff.head.quaternion.copy(headPose);
    mixer.update(reduced ? 0 : step);
    if (headPose) {
      headPose.copy(riff.head.quaternion);
      look.x += (look.tx - look.x) * 0.15;
      look.y += (look.ty - look.y) * 0.15;
      riff.head.rotateY(look.x * 0.6);
      riff.head.rotateX(-look.y * 0.3);
    }
    riff.scene.rotation.y = 0.35 + look.x * 0.25;
    renderer.render(scene, camera);
  };
  if (!reduced) once("Wave");
  loop();

  return {
    wave: () => !reduced && once("Wave"),
    nod: () => !reduced && once("Yes"),
    setRunning(on) {
      running = on;
      if (on) clock.getDelta();
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      mixer.stopAllAction();
      renderer.dispose();
    },
  };
}
