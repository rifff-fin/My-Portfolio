import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { gsap } from "../lib/gsap";
import { isReduced } from "../lib/motionPref";

/**
 * The site's background: a calm, cinematic space scene in the dark style of Interstellar.
 * A distant unseen star behind the top of the page is the only light; a huge planet's
 * horizon arcs across the bottom of the hero, lit from behind so only a thin crescent of
 * atmosphere glows; dust motes drift slowly for depth. Scrolling lifts the camera gently (the
 * planet sinks away) instead of flying past objects. Runs on the
 * GSAP ticker; with reduced motion it renders one still frame.
 */

const LIGHT_POS = new Vector3(7, 59, -150); // a distant, unseen star behind the top of the page
const PLANET_R = 60;

/* ---------- tiny value noise for the planet texture ---------- */
function makeNoise(seed = 1) {
  const perm = new Uint8Array(512);
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const p = Array.from({ length: 256 }, (_, i) => i).sort(() => rand() - 0.5);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = (h, x, y) => ((h & 1) ? x : -x) + ((h & 2) ? y : -y);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = fade(x);
    const v = fade(y);
    const a = perm[X] + Y;
    const b = perm[X + 1] + Y;
    const l1 = grad(perm[a], x, y) + u * (grad(perm[b], x - 1, y) - grad(perm[a], x, y));
    const l2 = grad(perm[a + 1], x, y - 1) + u * (grad(perm[b + 1], x - 1, y - 1) - grad(perm[a + 1], x, y - 1));
    return l1 + v * (l2 - l1);
  };
}

/** A muted, low-contrast surface: soft cloud bands with fine turbulence. */
function surfaceTexture() {
  const w = 1024;
  const h = 512;
  const noise = makeNoise(11);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h);
  const dark = new Color("#1b120d");
  const mid = new Color("#5a3a26");
  const light = new Color("#a7836a");
  const col = new Color();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const warp = noise(u * 5, v * 9) * 0.6 + noise(u * 13, v * 26) * 0.3;
      const band = 0.5 + 0.5 * Math.sin(v * 22 + warp * 2.4);
      const fine = 0.5 + 0.5 * noise(u * 60, v * 120);
      const t = band * 0.75 + fine * 0.25;
      if (t < 0.5) col.copy(dark).lerp(mid, t * 2);
      else col.copy(mid).lerp(light, (t - 0.5) * 2);
      const o = (y * w + x) * 4;
      img.data[o] = col.r * 255;
      img.data[o + 1] = col.g * 255;
      img.data[o + 2] = col.b * 255;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** The atmosphere: a rim of light that only glows on the side the star's light reaches. */
function atmosphere(radius) {
  const mat = new ShaderMaterial({
    uniforms: { uLight: { value: new Vector3(1, 0, 0) } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float rim = pow(1.0 - abs(dot(vN, vV)), 4.5);
        float lit = smoothstep(-0.1, 0.7, dot(vN, uLight));
        float a = rim * lit * 0.85;
        vec3 col = mix(vec3(1.0, 0.45, 0.15), vec3(1.0, 0.85, 0.65), lit);
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  return new Mesh(new SphereGeometry(radius, 96, 64), mat);
}

export function createSpaceScene(canvas) {
  const small = window.innerWidth < 700;
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.25);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 1500);
  scene.add(camera);

  // one distant star is the only real light; space stays dark
  scene.add(new AmbientLight(0x1c2030, 0.12));
  const sun = new DirectionalLight(0xffcfa0, 3.2);
  scene.add(sun);

  /* ---------- stars: a far sphere that travels with the camera ---------- */
  const STAR_N = small ? 1500 : 2800;
  const starPos = new Float32Array(STAR_N * 3);
  const starAttr = new Float32Array(STAR_N * 3);
  for (let i = 0; i < STAR_N; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    starPos.set([600 * s * Math.cos(t), 600 * u, 600 * s * Math.sin(t)], i * 3);
    starAttr.set([Math.pow(Math.random(), 3) * 2.6 + 0.7, Math.random() * 6.28, Math.random()], i * 3);
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute("position", new BufferAttribute(starPos, 3));
  starGeo.setAttribute("aStar", new BufferAttribute(starAttr, 3));
  const starMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: dpr } },
    vertexShader: /* glsl */ `
      attribute vec3 aStar; uniform float uTime; uniform float uDpr;
      varying float vA; varying float vWarm;
      void main() {
        vA = 0.6 + 0.4 * sin(uTime * (0.5 + aStar.y * 0.25) + aStar.y * 9.0);
        vWarm = aStar.z;
        gl_PointSize = aStar.x * uDpr;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA; varying float vWarm;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA;
        vec3 c = mix(vec3(0.8, 0.87, 1.0), vec3(1.0, 0.88, 0.74), vWarm);
        gl_FragColor = vec4(c * a, a);
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- the light's position (set in resize) ---------- */
  const lightPos = new Vector3();

  /* ---------- the planet: a horizon at the bottom of the hero ---------- */
  const surface = surfaceTexture();
  const planet = new Mesh(
    new SphereGeometry(PLANET_R, 128, 96),
    new MeshStandardMaterial({ map: surface, roughness: 1, metalness: 0 })
  );
  const air = atmosphere(PLANET_R * 1.025);
  scene.add(planet, air);

  /* ---------- dust motes: slow, soft, for depth (no streaks) ---------- */
  const MOTE_N = small ? 140 : 260;
  const motePos = new Float32Array(MOTE_N * 3);
  const moteSeed = new Float32Array(MOTE_N);
  for (let i = 0; i < MOTE_N; i++) {
    motePos.set([(Math.random() * 2 - 1) * 34, (Math.random() * 2 - 1) * 20, -Math.random() * 60], i * 3);
    moteSeed[i] = Math.random();
  }
  const moteGeo = new BufferGeometry();
  moteGeo.setAttribute("position", new BufferAttribute(motePos, 3));
  moteGeo.setAttribute("aSeed", new BufferAttribute(moteSeed, 1));
  const moteMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: dpr } },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; uniform float uDpr;
      varying float vA;
      void main() {
        vec3 p = position;
        p.z = mod(p.z + uTime * (0.35 + aSeed * 0.4), 60.0) - 62.0;
        p.x += sin(uTime * 0.15 + aSeed * 30.0) * 0.6;
        p.y += cos(uTime * 0.12 + aSeed * 20.0) * 0.4;
        vA = smoothstep(-62.0, -45.0, p.z) * smoothstep(-2.0, -10.0, p.z) * (0.25 + aSeed * 0.35);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (1.2 + aSeed * 2.0) * uDpr * (30.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA;
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.72) * a, a);
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const motes = new Points(moteGeo, moteMat);
  camera.add(motes);

  /* ---------- layout (depends on the window's shape) ---------- */
  let dirty = true;
  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // narrow screens see less sideways: pull the light in with them
    const f = Math.min(1, Math.max(0.36, camera.aspect / 1.6));
    lightPos.set(LIGHT_POS.x * f, LIGHT_POS.y, LIGHT_POS.z);
    sun.position.copy(lightPos);
    // the planet's horizon sits across the bottom of the first screen
    planet.position.set(8, -PLANET_R - 37 - (1 - f) * 8, -80);
    air.position.copy(planet.position);
    dirty = true;
  };

  /* ---------- motion ---------- */
  const state = { p: 0, px: 0, py: 0, tx: 0, ty: 0, t: 0, last: performance.now() };
  let lastFade = "";
  const look = new Vector3();
  const ahead = new Vector3();
  const lightView = new Vector3();

  const onPointer = (e) => {
    state.tx = (e.clientX / window.innerWidth) * 2 - 1;
    state.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const render = (now, still) => {
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    if (!still) state.t += dt;
    const t = state.t;

    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = still ? 0 : Math.min(1, Math.max(0, window.scrollY / Math.max(1, max)));
    state.p += (target - state.p) * (still ? 1 : 1 - Math.exp(-dt * 3));
    const p = state.p;
    const k = 1 - Math.exp(-dt * 1.5);
    state.px += ((still ? 0 : state.tx) - state.px) * k;
    state.py += ((still ? 0 : state.ty) - state.py) * k;

    // a backdrop: full strength in the hero, quiet behind the content, back for the finale
    const heroOut = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    const finale = Math.min(1, Math.max(0, (p - 0.86) / 0.14));
    const fade = still ? "" : (1 - 0.55 * heroOut + 0.35 * finale).toFixed(2);
    if (fade !== lastFade) {
      canvas.style.opacity = fade;
      lastFade = fade;
    }

    // camera: rises gently with scroll (the horizon sinks away), drifts, follows the pointer
    camera.position.set(
      state.px * 1.4 + (still ? 0 : Math.sin(t * 0.07) * 0.8) + p * 6,
      -state.py * 0.9 + (still ? 0 : Math.cos(t * 0.06) * 0.5) + p * 26,
      14 - p * 30
    );
    ahead.set(camera.position.x, camera.position.y - 2, camera.position.z - 100);
    look.lerpVectors(ahead, lightPos, 0.06 + p * 0.5);
    camera.lookAt(look);

    stars.position.copy(camera.position);
    starMat.uniforms.uTime.value = t;
    moteMat.uniforms.uTime.value = t;
    planet.rotation.y = t * 0.006;

    // the atmosphere glows on the side facing the light (direction in view space)
    lightView.copy(lightPos).sub(planet.position).normalize().transformDirection(camera.matrixWorldInverse);
    air.material.uniforms.uLight.value.copy(lightView);

    renderer.render(scene, camera);
  };

  const frame = () => {
    if (document.hidden) return;
    const now = performance.now();
    if (isReduced()) {
      if (dirty) render(now, true);
      dirty = false;
      return;
    }
    dirty = true;
    render(now, false);
  };

  resize();
  window.addEventListener("resize", resize);
  gsap.ticker.add(frame);

  return () => {
    gsap.ticker.remove(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointer);
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      o.material?.dispose?.();
    });
    surface.dispose();
    renderer.dispose();
  };
}
