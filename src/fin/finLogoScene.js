import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  Clock,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector4,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CORNER_ARCS, LOGO_ARCS, LOGO_BOX, LOGO_CIRCLE, LOGO_COLOR, LOGO_FOOT, LOGO_PATH, LOGO_STROKE } from "../brand/finLogo";

/*
 * The Fin logo in 3D, as on finprojukti.tech (D:\finprojukti\src\three: logoGeometry.ts,
 * logoMaterial.ts): amber glass under a clear coat, built from the measured 2D logo. Every
 * vertex knows how far along the path it is (aArc), so a node of light can travel the climb
 * and the corners can light up: hovering a step on the page sends the node to that corner.
 */

const UNIT = 1 / 100;
const CX = LOGO_BOX.x + LOGO_BOX.w / 2;
const CY = LOGO_BOX.y + LOGO_BOX.h / 2;
const toScene = (x, y) => [(x - CX) * UNIT, -(y - CY) * UNIT];
const VERTS = LOGO_PATH.map(([x, y]) => toScene(x, y));
const TUBE_R = (LOGO_STROKE / 2) * UNIT;
const BALL_R = LOGO_CIRCLE.r * UNIT;
const FOOT_C = toScene(LOGO_FOOT.x + LOGO_FOOT.w / 2, LOGO_FOOT.y + LOGO_FOOT.h / 2);
const BALL_C = toScene(LOGO_CIRCLE.cx, LOGO_CIRCLE.cy);
// how far up the logo each step lights: the first three corners, then the node
export const STEP_ARCS = [...CORNER_ARCS.slice(0, 3), 1];

function nearestArc(x, y) {
  let best = Infinity;
  let arc = 0;
  for (let i = 1; i < VERTS.length; i++) {
    const [ax, ay] = VERTS[i - 1];
    const [bx, by] = VERTS[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const d = (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2;
    if (d < best - 1e-9) {
      best = d;
      arc = LOGO_ARCS[i - 1] + (LOGO_ARCS[i] - LOGO_ARCS[i - 1]) * t;
    }
  }
  return arc;
}

function withArc(geo, fixed) {
  const pos = geo.getAttribute("position");
  const arc = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) arc[i] = fixed ?? nearestArc(pos.getX(i), pos.getY(i));
  geo.setAttribute("aArc", new BufferAttribute(arc, 1));
  return geo;
}

function buildPath(grow = 0) {
  const R = TUBE_R + grow;
  const parts = [];
  for (let i = 1; i < VERTS.length; i++) {
    const [ax, ay] = VERTS[i - 1];
    const [bx, by] = VERTS[i];
    const tube = new CylinderGeometry(R, R, Math.hypot(bx - ax, by - ay), 48, 1, true);
    if (ay === by) tube.rotateZ(Math.PI / 2);
    tube.translate((ax + bx) / 2, (ay + by) / 2, 0);
    parts.push(tube);
  }
  for (let i = 1; i < VERTS.length - 1; i++) {
    const joint = new SphereGeometry(R, 48, 32);
    joint.translate(VERTS[i][0], VERTS[i][1], 0);
    parts.push(joint);
  }
  const merged = mergeGeometries(parts.map((p) => withArc(p)));
  parts.forEach((p) => p.dispose());
  return merged;
}

const buildFoot = (grow = 0) =>
  withArc(new RoundedBoxGeometry(LOGO_FOOT.w * UNIT + grow * 2, LOGO_FOOT.h * UNIT + grow * 2, LOGO_FOOT.w * UNIT + grow * 2, 6, LOGO_FOOT.r * UNIT + grow), 0);
const buildBall = (grow = 0) => withArc(new SphereGeometry(BALL_R + grow, 64, 48), 1);

function materials() {
  const uniforms = {
    uDraw: { value: 0 },
    uHead: { value: 0 },
    uGlow: { value: 0 },
    uTail: { value: 0.14 },
    uFill: { value: 0 },
    uCorners: { value: new Vector4() },
    uCornerArcs: { value: new Vector4(...CORNER_ARCS) },
    uBall: { value: 0 },
    uHot: { value: new Color("#fff3e6") },
    uWarm: { value: new Color("#ff4a00") },
  };
  const body = new MeshPhysicalMaterial({
    color: LOGO_COLOR,
    roughness: 0.14,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.45,
  });
  body.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aArc;\nvarying float vArc;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvArc = aArc;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying float vArc;
uniform float uDraw, uHead, uGlow, uTail, uFill, uBall;
uniform vec4 uCorners, uCornerArcs;
uniform vec3 uHot, uWarm;`
      )
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vArc > uDraw + 0.0005) discard;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  float d = vArc - uHead;
  float core = exp(-(d * d) / (0.028 * 0.028));
  float behind = step(d, 0.0);
  float tail = behind * exp(d / max(uTail, 0.001));
  totalEmissiveRadiance += uGlow * (uHot * core * 3.2 + uWarm * tail * 0.9);
  totalEmissiveRadiance += uWarm * behind * uFill * 0.22;
  vec4 cd = vec4(vArc) - uCornerArcs;
  vec4 cg = uCorners * exp(-(cd * cd) / (0.016 * 0.016));
  totalEmissiveRadiance += mix(uWarm, uHot, 0.35) * (cg.x + cg.y + cg.z + cg.w) * 0.9;
  totalEmissiveRadiance += mix(uWarm, uHot, clamp(uBall - 1.0, 0.0, 1.0)) * step(0.9995, vArc) * uBall * 1.2;
  float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
  totalEmissiveRadiance += mix(uWarm, uHot, 0.25) * rim * 0.24 * (1.0 - step(0.9995, vArc) * 0.7);
  diffuseColor.rgb *= mix(0.78, 1.0, rim);
}`
      );
  };
  body.customProgramCacheKey = () => "portfolio-fin-logo-v1";
  const coat = new ShaderMaterial({
    uniforms: { uDraw: uniforms.uDraw, uColor: { value: new Color("#ffd2ad") }, uOpacity: { value: 0.5 } },
    vertexShader: `
attribute float aArc;
varying float vArc;
varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vArc = aArc;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uDraw, uOpacity;
uniform vec3 uColor;
varying float vArc;
varying vec3 vN;
varying vec3 vV;
void main() {
  if (vArc > uDraw + 0.0005) discard;
  float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), 3.4);
  gl_FragColor = vec4(uColor * f * uOpacity, f * uOpacity);
}`,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  return { body, coat, uniforms };
}

/**
 * Starts the logo on a canvas. The logo builds itself along its path (the node of light runs
 * from the foot to the ball), then turns slowly and leans toward the pointer. `setStep(i)`
 * lights the climb to step i's corner (−1: rest). Renders only while `setActive(true)`.
 */
export function createFinLogoScene(canvas, { reduced = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const key = new DirectionalLight(new Color("#fff1e0"), 1.6);
  key.position.set(3, 5, 6);
  const warm = new PointLight(new Color("#ff7a1b"), 20, 12);
  warm.position.set(-3, -1, 3);
  scene.add(key, warm);

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 9.2);

  const { body, coat, uniforms } = materials();
  const logo = new Group();
  const pathGeo = buildPath();
  const coatGeo = buildPath(0.014);
  logo.add(new Mesh(pathGeo, body), new Mesh(coatGeo, coat));
  const foot = new Group();
  foot.position.set(FOOT_C[0], FOOT_C[1], 0);
  const footGeo = buildFoot();
  const footCoat = buildFoot(0.014);
  foot.add(new Mesh(footGeo, body), new Mesh(footCoat, coat));
  const ball = new Group();
  ball.position.set(BALL_C[0], BALL_C[1], 0);
  const ballGeo = buildBall();
  const ballCoat = buildBall(0.014);
  ball.add(new Mesh(ballGeo, body), new Mesh(ballCoat, coat));
  logo.add(foot, ball);
  scene.add(logo);

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.75 ? 11.5 : 9.2;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  // the build, then the rest state; a step moves the node to its corner
  const state = { build: reduced ? 1 : 0, head: reduced ? 1 : 0, glow: 0, fill: 0, corners: [0, 0, 0, 0], ball: reduced ? 1 : 0 };
  const target = { head: 1, glow: 0.25, fill: 0, corners: [0, 0, 0, 0], ball: 1 };
  let active = true;
  let raf = 0;
  const clock = new Clock();
  const ease = (a, b, k) => a + (b - a) * k;

  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!active || document.hidden) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (state.build < 1) {
      state.build = Math.min(1, state.build + dt / 1.8);
      state.head = state.build;
      state.glow = 1;
    } else {
      const k = 1 - Math.exp(-dt * 5);
      state.head = ease(state.head, target.head, k);
      state.glow = ease(state.glow, target.glow + (target.glow < 0.5 ? 0.12 * Math.sin(t * 2) : 0), k);
      state.fill = ease(state.fill, target.fill, k);
      state.ball = ease(state.ball, target.ball, k);
      state.corners = state.corners.map((c, i) => ease(c, target.corners[i], k));
    }
    uniforms.uDraw.value = state.build;
    uniforms.uHead.value = state.head;
    uniforms.uGlow.value = state.glow;
    uniforms.uFill.value = state.fill;
    uniforms.uBall.value = state.build >= 1 ? state.ball : 0;
    uniforms.uCorners.value.set(...state.corners);

    pointer.x = ease(pointer.x, pointer.tx, 1 - Math.exp(-dt * 4));
    pointer.y = ease(pointer.y, pointer.ty, 1 - Math.exp(-dt * 4));
    logo.rotation.y = (reduced ? 0 : Math.sin(t * 0.45) * 0.32) + pointer.x * 0.35;
    logo.rotation.x = pointer.y * 0.18;
    logo.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.06;
    renderer.render(scene, camera);
  };
  loop();

  return {
    setStep(i) {
      if (i < 0) {
        Object.assign(target, { head: 1, glow: 0.25, fill: 0, corners: [0, 0, 0, 0], ball: 1 });
      } else {
        const arc = STEP_ARCS[i];
        Object.assign(target, {
          head: arc,
          glow: 1,
          fill: 1,
          corners: [0, 1, 2, 3].map((c) => (CORNER_ARCS[c] <= arc + 0.001 ? 1 : 0)),
          ball: i === 3 ? 2 : 0.4,
        });
      }
    },
    /**
     * The climb, as finprojukti.tech's process section does it, by any hand (here: the
     * pointer): the node of light at `p` (0..1) along the path, the path behind it lit, every
     * corner it has passed lit, the ball at the end.
     */
    setProgress(p) {
      const arc = Math.max(0.02, Math.min(1, p));
      Object.assign(target, {
        head: arc,
        glow: 1,
        fill: 1,
        corners: [0, 1, 2, 3].map((c) => (CORNER_ARCS[c] <= arc + 0.001 ? 1 : 0)),
        ball: arc > 0.985 ? 2 : 0.4,
      });
    },
    setActive(on) {
      active = on;
      if (on) clock.getDelta();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      [pathGeo, coatGeo, footGeo, footCoat, ballGeo, ballCoat].forEach((g) => g.dispose());
      body.dispose();
      coat.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
