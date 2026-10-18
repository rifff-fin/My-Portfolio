import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector4,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  CORNER_ARCS,
  LOGO_ARCS,
  LOGO_BOX,
  LOGO_CIRCLE,
  LOGO_COLOR,
  LOGO_FOOT,
  LOGO_PATH,
  LOGO_STROKE,
} from "../brand/finLogo";
import { radialTexture } from "./core";

/**
 * The 3D Fin logo, built from the measured 2D geometry. Units: 100 px = 1, centred on the
 * logo's bounding box, y up, the logo in the z = 0 plane.
 *
 * Path: open cylinders between the vertices plus a sphere at each corner; seen from the front
 * that is exactly the 2D stroke with round joins. The foot is a rounded block, the end a ball.
 * Every vertex carries `aArc` (0..1 along the centreline), which drives the build, the
 * travelling light node and the corner lights in the shader.
 */
const UNIT = 0.01;
const CX = LOGO_BOX.x + LOGO_BOX.w / 2;
const CY = LOGO_BOX.y + LOGO_BOX.h / 2;
const toScene = (x, y) => [(x - CX) * UNIT, -(y - CY) * UNIT];

const VERTS = LOGO_PATH.map(([x, y]) => toScene(x, y));
export const TUBE_R = (LOGO_STROKE / 2) * UNIT;
export const BALL_R = LOGO_CIRCLE.r * UNIT;
export const FOOT = {
  w: LOGO_FOOT.w * UNIT,
  h: LOGO_FOOT.h * UNIT,
  d: LOGO_FOOT.w * UNIT,
  r: LOGO_FOOT.r * UNIT,
  center: toScene(LOGO_FOOT.x + LOGO_FOOT.w / 2, LOGO_FOOT.y + LOGO_FOOT.h / 2),
};
export const BALL_CENTER = toScene(LOGO_CIRCLE.cx, LOGO_CIRCLE.cy);
export const MODEL_HEIGHT = LOGO_BOX.h * UNIT;

/** Point on the centreline at arc position `t` (0..1), in model units. */
export function pointAt(t, out = { x: 0, y: 0 }) {
  const a = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < LOGO_ARCS.length - 1 && LOGO_ARCS[i] < a) i++;
  const a0 = LOGO_ARCS[i - 1];
  const a1 = LOGO_ARCS[i];
  const k = a1 > a0 ? (a - a0) / (a1 - a0) : 0;
  out.x = VERTS[i - 1][0] + (VERTS[i][0] - VERTS[i - 1][0]) * k;
  out.y = VERTS[i - 1][1] + (VERTS[i][1] - VERTS[i - 1][1]) * k;
  return out;
}

/** Arc position (0..1) of the centreline point nearest to (x, y). */
function nearestArc(x, y) {
  let best = Infinity;
  let arc = 0;
  for (let i = 1; i < VERTS.length; i++) {
    const [ax, ay] = VERTS[i - 1];
    const [bx, by] = VERTS[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len2));
    const px = ax + dx * t - x;
    const py = ay + dy * t - y;
    const d = px * px + py * py;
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

function buildPath() {
  const parts = [];
  for (let i = 1; i < VERTS.length; i++) {
    const [ax, ay] = VERTS[i - 1];
    const [bx, by] = VERTS[i];
    const len = Math.hypot(bx - ax, by - ay);
    const tube = new CylinderGeometry(TUBE_R, TUBE_R, len, 40, 1, true);
    if (ay === by) tube.rotateZ(Math.PI / 2);
    tube.translate((ax + bx) / 2, (ay + by) / 2, 0);
    parts.push(tube);
  }
  for (let i = 1; i < VERTS.length - 1; i++) {
    const joint = new SphereGeometry(TUBE_R, 40, 24);
    joint.translate(VERTS[i][0], VERTS[i][1], 0);
    parts.push(joint);
  }
  const merged = mergeGeometries(parts.map((p) => withArc(p)));
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Satin orange with a clear coat, plus shader additions driven by `aArc`:
 *   uDraw     the build: anything further along than this is not drawn
 *   uHead     where the light node is (arc 0..1), uGlow its brightness, uTail its tail
 *   uFill     the path behind the node stays lit
 *   uCorners  the four corners' glow, uBall the end ball's glow
 */
function createLogoMaterial() {
  const uniforms = {
    uDraw: { value: 1 },
    uHead: { value: 1 },
    uGlow: { value: 0 },
    uTail: { value: 0.16 },
    uFill: { value: 0 },
    uCorners: { value: new Vector4() },
    uCornerArcs: { value: new Vector4(...CORNER_ARCS) },
    uBall: { value: 0 },
    uHot: { value: new Color("#fff3e6") },
    uWarm: { value: new Color("#ff4a00") },
  };

  const material = new MeshPhysicalMaterial({
    color: LOGO_COLOR,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.14,
  });

  material.onBeforeCompile = (shader) => {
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
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
if (vArc > uDraw + 0.0005) discard;`
      )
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
}`
      );
  };
  material.customProgramCacheKey = () => "fin-logo-v2";
  return { material, uniforms };
}

/**
 * The whole model as a rig:
 *   root → body (pivot at the bottom of the foot) → inner (logo space)
 *   inner holds the path, the foot, the halo node and the head (the ball).
 */
export function buildFinModel() {
  const { material, uniforms } = createLogoMaterial();
  const root = new Group();

  const body = new Group();
  body.position.set(FOOT.center[0], FOOT.center[1] - FOOT.h / 2, 0);
  root.add(body);
  const inner = new Group();
  inner.position.set(-body.position.x, -body.position.y, 0);
  body.add(inner);

  const pathGeo = buildPath();
  const path = new Mesh(pathGeo, material);
  inner.add(path);

  const footGeo = withArc(new RoundedBoxGeometry(FOOT.w, FOOT.h, FOOT.d, 5, FOOT.r), 0);
  const foot = new Mesh(footGeo, material);
  foot.position.set(FOOT.center[0], FOOT.center[1], 0);
  inner.add(foot);

  const head = new Group();
  head.position.set(BALL_CENTER[0], BALL_CENTER[1], 0);
  inner.add(head);
  const ballGeo = withArc(new SphereGeometry(BALL_R, 56, 40), 1);
  const ball = new Mesh(ballGeo, material);
  head.add(ball);

  const haloTex = radialTexture([
    [0, "rgba(255, 248, 238, 1)"],
    [0.08, "rgba(255, 232, 205, 0.9)"],
    [0.22, "rgba(255, 160, 80, 0.45)"],
    [0.5, "rgba(255, 122, 27, 0.12)"],
    [1, "rgba(255, 122, 27, 0)"],
  ]);
  const haloMat = new SpriteMaterial({
    map: haloTex,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const halo = new Sprite(haloMat);
  halo.scale.setScalar(1.1);
  inner.add(halo);

  const tmp = { x: 0, y: 0 };

  return {
    root,
    body,
    inner,
    path,
    foot,
    head,
    ball,
    halo,
    uniforms,
    /** Moves the halo sprite onto the light node; call after changing uHead / uGlow. */
    syncHalo() {
      pointAt(uniforms.uHead.value, tmp);
      halo.position.set(tmp.x, tmp.y, TUBE_R + 0.05);
      haloMat.opacity = Math.min(1, uniforms.uGlow.value) * 0.9;
    },
    dispose() {
      [pathGeo, footGeo, ballGeo].forEach((g) => g.dispose());
      material.dispose();
      haloMat.dispose();
      haloTex.dispose();
    },
  };
}
