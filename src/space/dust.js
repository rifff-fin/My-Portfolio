import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  NearestFilter,
  OrthographicCamera,
  Points,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector4,
  WebGLRenderer,
} from "three";
import { gsap } from "../lib/gsap";
import { isReduced } from "../lib/motionPref";
import { dustBus } from "./dustBus";
import { burstShape, globeShape, logoShape, orbitsShape, roadShape, wordShape } from "./shapes";

/**
 * The journey's companion: one field of orange dust that travels down the page with you.
 * Elements marked [data-dust="<shape>"] are its stops. While a stop is near the middle of the
 * screen the dust gathers into that shape inside the element's box (the Fin logo, the road
 * along the timeline, a globe, orbits, a burst, and "Fin." at the end). Between stops it is
 * unseen: it shows only while it gathers, so the page itself stays plain charcoal.
 *
 * One Points draw call. Every shape is a row block in a float texture, so the vertex shader
 * blends between any two of them (plus the free dust) with per-particle stagger. Positions are
 * in CSS pixels (an orthographic camera the size of the window). With reduced motion the dust
 * snaps to the current stop, nothing drifts, and a frame is drawn only when something moved.
 */

const TEX_W = 256;
const SHAPES = ["logo", "road", "globe", "orbits", "burst", "word"];

const vertexShader = /* glsl */ `
  uniform sampler2D uShapes;
  uniform float uRows;
  uniform vec4 uA;      // stop A: centre x, centre y (px), px per shape unit, shape index
  uniform vec4 uB;      // stop B
  uniform vec4 uMA;     // stop A: spin (−1: turned by uYaw / uPitch), flow, density, is-logo
  uniform vec4 uMB;
  uniform vec2 uW;      // how gathered each stop is (0..1)
  uniform vec2 uG;      // how far the globe has grown, on its own clock (1 for other shapes)
  uniform vec2 uF;      // how visible each stop's dots are (the globe dims as it leaves)
  uniform float uTime;
  uniform float uMove;  // 0 with reduced motion
  uniform float uScroll;
  uniform vec2 uView;
  uniform vec3 uPointer; // x, y (px, centred, y up), strength
  uniform float uDpr;
  uniform float uLit;
  uniform vec2 uTurn;   // the skills globe's yaw and pitch
  attribute float aIndex;
  attribute vec4 aSeed;
  varying vec3 vColor;
  varying float vAlpha;

  vec4 fetchShape(float shape) {
    int i = int(aIndex);
    return texelFetch(uShapes, ivec2(i % ${TEX_W}, int(shape * uRows) + i / ${TEX_W}), 0);
  }

  // a shape point placed on the page; also returns its brightness
  vec2 place(vec4 S, vec4 M, out float bright) {
    vec4 pt = fetchShape(S.w);
    vec3 p = pt.xyz;
    bright = M.x < 0.0 ? fract(pt.w) : pt.w; // the globe packs its growth order in w
    if (M.x != 0.0) {
      bool turned = M.x < 0.0;
      float a = turned ? -uTurn.x : uTime * M.x;
      float c = cos(a), s = sin(a);
      p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
      float t = turned ? uTurn.y : 0.347; // tipped toward you
      float ct = cos(t), sn = sin(t);
      p = vec3(p.x, ct * p.y - sn * p.z, sn * p.y + ct * p.z);
      bright *= 0.45 + 0.55 * smoothstep(-0.5, 0.5, p.z);
    }
    if (M.y != 0.0) {
      p.x = fract(p.x + 0.5 + uTime * M.y) - 0.5;
      bright *= smoothstep(0.5, 0.4, abs(p.x));
    }
    if (M.w > 0.5) {
      // the Fin logo: lit up to the hovered step, otherwise brighter toward the node
      bright = uLit > 1.5 ? 0.45 + 0.55 * pt.w : (pt.w <= uLit + 0.002 ? 1.0 : 0.24);
    }
    return S.xy + p.xy * S.z;
  }

  vec3 ramp(float v) {
    vec3 deep = vec3(0.55, 0.16, 0.02);
    vec3 orange = vec3(1.0, 0.478, 0.106);
    vec3 cream = vec3(1.0, 0.93, 0.84);
    return v < 0.5 ? mix(deep, orange, v * 2.0) : mix(orange, cream, v * 2.0 - 1.0);
  }

  void main() {
    // free dust: spread over the screen, slower than the page, so you feel the travel
    float depth = aSeed.z;
    float H = uView.y * 1.3;
    vec2 free = vec2(
      (aSeed.x - 0.5) * uView.x * 1.12 + sin(uTime * 0.05 + aSeed.w * 30.0) * 14.0 * uMove,
      mod(aSeed.y * H + uScroll * (0.06 + depth * 0.45) * uMove + uTime * (2.0 + depth * 6.0) * uMove, H) - H * 0.5
    );

    // each particle joins a little later than the last, so shapes assemble and let go as dust;
    // the globe grows in order instead: its timelines, then the branches from base to tip
    float st = aSeed.w * 0.4;
    float stA = uMA.x < 0.0 ? floor(fetchShape(uA.w).w) * 0.065 + aSeed.w * 0.06 : st;
    float stB = uMB.x < 0.0 ? floor(fetchShape(uB.w).w) * 0.065 + aSeed.w * 0.06 : st;
    // the globe grows with time, not with the scroll: its weight only says it is here
    float gA = smoothstep(stA, stA + (uMA.x < 0.0 ? 0.42 : 0.5), uMA.x < 0.0 ? min(uW.x, uG.x) : uW.x);
    float gB = smoothstep(stB, stB + (uMB.x < 0.0 ? 0.42 : 0.5), uMB.x < 0.0 ? min(uW.y, uG.y) : uW.y);
    float g = gA + gB;
    if (g > 1.0) { gA /= g; gB /= g; g = 1.0; }

    float bA = 0.0, bB = 0.0;
    vec2 pA = gA > 0.0 ? place(uA, uMA, bA) : vec2(0.0);
    vec2 pB = gB > 0.0 ? place(uB, uMB, bB) : vec2(0.0);
    vec2 pos = free * (1.0 - g) + pA * gA + pB * gB;

    // in transit the dust swirls; at rest it shimmers
    float transit = g * (1.0 - g) * 4.0;
    pos += vec2(
      sin(pos.y * 0.011 + uTime * 1.3 + aSeed.x * 6.28),
      cos(pos.x * 0.012 + uTime * 1.1 + aSeed.y * 6.28)
    ) * 64.0 * transit * uMove;
    pos += vec2(sin(uTime * 1.7 + aSeed.x * 40.0), cos(uTime * 1.3 + aSeed.y * 40.0)) * 0.7 * g * uMove;

    // the cursor parts the dust
    vec2 d = pos - uPointer.xy;
    float dist = length(d);
    float push = uPointer.z * g * smoothstep(120.0, 0.0, dist);
    pos += (dist > 0.001 ? d / dist : vec2(0.0)) * push * 28.0;

    float bright = g > 0.0 ? (bA * gA + bB * gB) / g : 0.0;
    float dens = g > 0.0 ? (uMA.z * gA + uMB.z * gB) / g : 1.0;
    float freeAlpha = 0.0; // free dust is unseen; it shows as it gathers
    float fade = g > 0.0 ? (gA * uF.x + gB * uF.y) / g : 1.0;
    vAlpha = mix(freeAlpha, (0.3 + 0.7 * bright) * dens, g) * fade;
    vColor = ramp(mix(0.72 + 0.2 * aSeed.y, bright, g));

    float freeSize = 0.8 + depth * 2.0;
    float shapeSize = (1.2 + bright * 1.5) * mix(0.75, 1.0, dens);
    gl_PointSize = mix(freeSize, shapeSize, g) * uDpr;
    gl_Position = projectionMatrix * vec4(pos, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.12, d) * vAlpha;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function createDust(canvas) {
  const small = window.innerWidth < 700;
  const rows = small ? 40 : 80; // 10 240 or 20 480 particles
  const N = rows * TEX_W;

  const built = await Promise.all([
    logoShape(N),
    roadShape(N),
    globeShape(N),
    orbitsShape(N),
    burstShape(N),
    wordShape("Fin.", N),
  ]);
  const shapes = Object.fromEntries(SHAPES.map((name, i) => [name, { ...built[i], index: i }]));

  const texData = new Float32Array(TEX_W * rows * SHAPES.length * 4);
  built.forEach((s, i) => texData.set(s.pts, i * N * 4));
  const tex = new DataTexture(texData, TEX_W, rows * SHAPES.length, RGBAFormat, FloatType);
  tex.minFilter = tex.magFilter = NearestFilter;
  tex.needsUpdate = true;

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  const camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const scene = new Scene();

  const index = new Float32Array(N);
  const seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    index[i] = i;
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute("aIndex", new BufferAttribute(index, 1));
  geo.setAttribute("aSeed", new BufferAttribute(seed, 4));

  const u = {
    uShapes: { value: tex },
    uRows: { value: rows },
    uA: { value: new Vector4() },
    uB: { value: new Vector4() },
    uMA: { value: new Vector4() },
    uMB: { value: new Vector4() },
    uW: { value: { x: 0, y: 0 } },
    uG: { value: { x: 1, y: 1 } },
    uF: { value: { x: 1, y: 1 } },
    uTime: { value: 0 },
    uMove: { value: 1 },
    uScroll: { value: 0 },
    uView: { value: { x: 1, y: 1 } },
    uPointer: { value: { x: 0, y: 0, z: 0 } },
    uDpr: { value: dpr },
    uLit: { value: 2 },
    uTurn: { value: { x: 0, y: 0.35 } },
  };
  const material = new ShaderMaterial({
    uniforms: u,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    premultipliedAlpha: true,
  });
  const points = new Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);

  /* ---------- the stops ---------- */
  let stops = [];
  const collect = () => {
    const prev = new Map(stops.map((s) => [s.el, s.w]));
    stops = [...document.querySelectorAll("[data-dust]")]
      .filter((el) => shapes[el.dataset.dust])
      .map((el) => ({ el, shape: shapes[el.dataset.dust], w: prev.get(el) ?? 0, rect: null }));
  };
  collect();

  /* ---------- size ---------- */
  let vw = 0;
  let vh = 0;
  let dirty = true;
  const resize = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.left = -vw / 2;
    camera.right = vw / 2;
    camera.top = vh / 2;
    camera.bottom = -vh / 2;
    camera.updateProjectionMatrix();
    u.uView.value.x = vw;
    u.uView.value.y = vh;
    collect();
    dirty = true;
  };

  /* ---------- the cursor ---------- */
  const pointer = { x: 0, y: 0, on: 0, z: 0 };
  const onPointer = (e) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = e.clientX - vw / 2;
    pointer.y = vh / 2 - e.clientY;
    pointer.on = 1;
  };
  const onLeave = () => {
    pointer.on = 0;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  /* ---------- per frame ---------- */
  const setStop = (S, M, stop) => {
    const r = stop.rect;
    const { box, fill, spin = 0, index: shapeIndex } = stop.shape;
    const scale = Math.min(r.width / box.w, r.height / box.h);
    // thin the dust out when a shape is drawn small, so it reads as dust, not a solid blob
    const perPoint = (scale * scale * box.w * box.h * fill) / N;
    S.set(r.left + r.width / 2 - vw / 2, vh / 2 - (r.top + r.height / 2), scale, shapeIndex);
    // the skills globe turns with its skill points (dustBus.globe), not on its own
    M.set(stop.shape === shapes.globe ? -1 : spin, stop.shape === shapes.road ? 0.012 : 0, Math.min(1, Math.max(0.2, perPoint / 5)), stop.shape === shapes.logo ? 1 : 0);
  };

  let last = performance.now();
  let lastY = -1;
  let time = 0;
  const frame = () => {
    if (document.hidden || dustBus.paused) return; // tab hidden, or the gate / the game is up
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const reduced = isReduced();
    const y = window.scrollY;

    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.4);
    const turn = u.uTurn.value;
    let changed = dirty || y !== lastY || turn.x !== dustBus.globe.yaw || turn.y !== dustBus.globe.pitch;
    turn.x = dustBus.globe.yaw;
    turn.y = dustBus.globe.pitch;
    for (const s of stops) {
      const r = s.el.getBoundingClientRect();
      s.rect = r;
      let target = 0;
      if (r.width > 0 && r.height > 0) {
        // near the middle of the screen, up and down, and (in the film strip) side to side;
        // the globe holds on to its dots for as long as it is on the screen at all
        const c = Math.abs((r.top + r.height / 2 - vh / 2) / vh);
        const cx = Math.abs((r.left + r.width / 2 - vw / 2) / vw);
        const side = 1 - smooth(0.32, 0.72, cx);
        if (s.shape === shapes.globe) {
          // the globe keeps every dot, in place, until it has left the screen: it dims at the
          // very edge, and only once it is gone (and dark) do its dots go
          target = c < 1 ? side : 0;
          s.fade = 1 - smooth(0.72, 0.98, c);
        } else target = (1 - smooth(0.3, 0.78, c)) * side;
      } else if (s.shape === shapes.globe) s.fade = 0;
      const w = s.w + (target - s.w) * k;
      if (Math.abs(w - s.w) > 1e-4) changed = true;
      s.w = Math.abs(w - target) < 1e-4 ? target : w;
      if (s.shape === shapes.globe && target === 0 && (s.fade ?? 1) < 0.02) s.w = 0; // gone, and dark: let go at once
      // the globe's own clock: once it is here its main lines show and its branches grow in
      // within seconds, then the outer ones keep slowly drawing back and growing again
      if (s.shape === shapes.globe) {
        if (reduced) s.grow = 1;
        else {
          if (s.w > 0.5) s.age = (s.age ?? 0) + dt; // once grown, it stays grown
          const age = s.age ?? 0;
          // the main lines show at once, the branches follow in about three seconds
          s.grow = age < 3.3 ? 0.45 + age / 6 : 1 - 0.3 * (0.5 - 0.5 * Math.cos(((age - 3.3) / 12) * Math.PI * 2));
          if (s.w > 0.001) changed = true;
        }
      } else s.grow = 1;
    }
    if (reduced && !changed) return;

    // the two stops nearest to being "here"
    let a = null;
    let b = null;
    for (const s of stops) {
      if (s.w <= 0.001) continue;
      if (!a || s.w > a.w) {
        b = a;
        a = s;
      } else if (!b || s.w > b.w) b = s;
    }
    if (a) setStop(u.uA.value, u.uMA.value, a);
    if (b) setStop(u.uB.value, u.uMB.value, b);
    // the globe comes first: the stop beside it only gets the dots the globe has let go of,
    // so they never leave it for the next section while it is still there
    let wa = a ? a.w : 0;
    let wb = b ? b.w : 0;
    if (a?.shape === shapes.globe) wb = Math.min(wb, Math.max(0, 1 - wa));
    else if (b?.shape === shapes.globe) wa = Math.min(wa, Math.max(0, 1 - wb));
    u.uW.value.x = wa;
    u.uW.value.y = wb;
    u.uG.value.x = a ? a.grow : 1;
    u.uG.value.y = b ? b.grow : 1;
    u.uF.value.x = a ? (a.fade ?? 1) : 1;
    u.uF.value.y = b ? (b.fade ?? 1) : 1;

    if (!reduced) time += dt;
    u.uTime.value = time;
    u.uMove.value = reduced ? 0 : 1;
    u.uScroll.value = y;
    pointer.z += ((reduced ? 0 : pointer.on) - pointer.z) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    u.uPointer.value.x = pointer.x;
    u.uPointer.value.y = pointer.y;
    u.uPointer.value.z = pointer.z;
    // the logo's lit length eases between steps; "all lit" (2) switches at once
    const lit = u.uLit.value;
    const snap = reduced || dustBus.lit > 1.5 || lit > 1.5;
    u.uLit.value = snap ? dustBus.lit : lit + (dustBus.lit - lit) * (1 - Math.exp(-dt * 10));

    renderer.render(scene, camera);
    lastY = y;
    dirty = false;
  };

  resize();
  window.addEventListener("resize", resize);
  gsap.ticker.add(frame);

  return () => {
    gsap.ticker.remove(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    geo.dispose();
    material.dispose();
    tex.dispose();
    renderer.dispose();
  };
}
