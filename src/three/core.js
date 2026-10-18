import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  PMREMGenerator,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { isReduced } from "../lib/motionPref";

/** The site's motion setting (OS preference or the header's Motion switch). */
export const prefersReducedMotion = isReduced;

/**
 * A transparent WebGL stage for one canvas: studio lighting (RoomEnvironment reflections plus a
 * key and a warm rim light), a camera that follows the canvas size, and a render loop that
 * stops while the tab is hidden or the owner pauses it (offscreen).
 */
export function createStage(canvas, { fov = 30, z = 10, maxDpr = 1.5 } = {}) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  scene.add(new AmbientLight(0xffffff, 0.18));
  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new DirectionalLight(0xffd9b8, 1.1);
  rim.position.set(-6, -1, -5);
  scene.add(rim);

  const camera = new PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.set(0, 0, z);

  const size = { w: 1, h: 1 };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    size.w = Math.max(1, r.width);
    size.h = Math.max(1, r.height);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let tick = null;
  let raf = 0;
  let running = false;
  let wanted = true; // the owner wants it running (in view)
  let last = 0;

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (tick) tick(dt, now / 1000);
    renderer.render(scene, camera);
  };
  const start = () => {
    if (running || document.hidden || !wanted) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVisibility);

  return {
    renderer,
    scene,
    camera,
    size,
    setTick(fn) {
      tick = fn;
    },
    setActive(on) {
      wanted = on;
      if (on) start();
      else stop();
    },
    start,
    dispose() {
      stop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      envRT.dispose();
      room.traverse?.((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
      renderer.dispose();
    },
  };
}

/** Soft radial texture (shadows, halos), drawn once in a 2D canvas. */
export function radialTexture(stops, size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Frame-rate independent smoothing factor. */
export const damp = (lambda, dt) => 1 - Math.exp(-lambda * dt);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
