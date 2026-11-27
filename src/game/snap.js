import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Matrix4, Points, PointsMaterial, Vector3 } from "three";

/**
 * The snap. Every object in `targets` turns to glowing dust: points taken from its surface,
 * in its own colour, that peel off in a wave spreading out from the snap and drift away on the
 * wind while they fade. `undo` runs it backwards and puts the world together again.
 * The dust is one Points object; its positions are worked out on the CPU (cheap at this size).
 */
export function createSnap({ scene, small }) {
  const MAX = small ? 7000 : 16000;
  const pos = new Float32Array(MAX * 3);
  const col = new Float32Array(MAX * 3);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("color", new BufferAttribute(col, 3));
  // each mote a soft round glow
  const dot = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.35, "rgba(255,255,255,0.6)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return new CanvasTexture(c);
  })();
  const mat = new PointsMaterial({ size: 0.16, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);

  // per point: start position, velocity, its object's delay, its life, base colour
  const p0 = new Float32Array(MAX * 3);
  const vel = new Float32Array(MAX * 3);
  const delay = new Float32Array(MAX);
  const life = new Float32Array(MAX);
  const base = new Float32Array(MAX * 3);
  let n = 0;
  let objects = []; // { o, delay }
  let others = []; // points and sprites: hidden at once
  let t = 0;
  let dir = 0; // +1 turning to dust, −1 coming back, 0 still
  let end = 0;
  let state = "whole"; // "whole" | "dusting" | "dust" | "undoing"
  const m4 = new Matrix4();
  const mi = new Matrix4();
  const v = new Vector3();
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const tint = new Color();
  const dustTone = new Color("#ffb070");

  const colourOf = (o) => {
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m?.emissive && m.emissiveIntensity > 0.5 && m.emissive.getHex()) return tint.copy(m.emissive);
    if (m?.color) return tint.copy(m.color);
    return tint.set("#ff8a3d");
  };

  /** turn these to dust, from `origin` outward */
  const snap = (targets, origin) => {
    if (state !== "whole") return false;
    const meshes = [];
    others = [];
    for (const root of targets) {
      root.traverse((o) => {
        if (!o.visible) return;
        if ((o.isMesh || o.isInstancedMesh) && o.geometry?.attributes.position) meshes.push(o);
        else if (o.isPoints || o.isSprite || o.isLine) others.push(o);
      });
    }
    // how many points each object gets: by its size, more for what is near
    const weights = meshes.map((o) => {
      o.updateWorldMatrix(true, false);
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      o.getWorldPosition(v);
      const d = v.distanceTo(origin);
      const inst = o.isInstancedMesh ? Math.sqrt(o.count) : 1;
      return { o, d, w: (Math.min(r, 12) ** 2 * inst) / (1 + (d / 22) ** 2) };
    });
    const total = weights.reduce((s, x) => s + x.w, 0) || 1;
    n = 0;
    objects = [];
    let maxDelay = 0;
    for (const { o, d, w } of weights) {
      const count = Math.min(MAX - n, Math.max(3, Math.round((MAX * w) / total)));
      const dl = Math.min(2.4, d * 0.03) + Math.random() * 0.35;
      maxDelay = Math.max(maxDelay, dl);
      objects.push({ o, delay: dl });
      if (count <= 0) continue;
      const g = o.geometry;
      const P = g.attributes.position;
      const I = g.index;
      const tris = I ? I.count / 3 : P.count / 3;
      colourOf(o);
      for (let k = 0; k < count && n < MAX; k++) {
        // a random point on a random triangle, in the world
        const tri = Math.floor(Math.random() * tris);
        const ia = I ? I.getX(tri * 3) : tri * 3;
        const ib = I ? I.getX(tri * 3 + 1) : tri * 3 + 1;
        const ic = I ? I.getX(tri * 3 + 2) : tri * 3 + 2;
        a.fromBufferAttribute(P, ia);
        b.fromBufferAttribute(P, ib);
        c.fromBufferAttribute(P, ic);
        let r1 = Math.random();
        let r2 = Math.random();
        if (r1 + r2 > 1) {
          r1 = 1 - r1;
          r2 = 1 - r2;
        }
        v.copy(a).addScaledVector(b.sub(a), r1).addScaledVector(c.sub(a), r2);
        if (o.isInstancedMesh) {
          o.getMatrixAt(Math.floor(Math.random() * o.count), mi);
          m4.multiplyMatrices(o.matrixWorld, mi);
          v.applyMatrix4(m4);
        } else v.applyMatrix4(o.matrixWorld);
        p0[n * 3] = v.x;
        p0[n * 3 + 1] = v.y;
        p0[n * 3 + 2] = v.z;
        // the wind takes it: away and up, a little outward from the snap, a little at random
        const ox = v.x - origin.x;
        const oz = v.z - origin.z;
        const od = Math.hypot(ox, oz) || 1;
        const s = 1 + Math.random() * 1.8;
        vel[n * 3] = (0.9 + (ox / od) * 0.4 + (Math.random() - 0.5) * 0.8) * s;
        vel[n * 3 + 1] = (0.5 + Math.random() * 0.9) * s;
        vel[n * 3 + 2] = (-0.5 + (oz / od) * 0.4 + (Math.random() - 0.5) * 0.8) * s;
        delay[n] = dl + Math.random() * 0.45;
        life[n] = 2.2 + Math.random() * 1.6;
        const mix = 0.35;
        base[n * 3] = tint.r * (1 - mix) + dustTone.r * mix;
        base[n * 3 + 1] = tint.g * (1 - mix) + dustTone.g * mix;
        base[n * 3 + 2] = tint.b * (1 - mix) + dustTone.b * mix;
        n++;
      }
    }
    end = maxDelay + 0.45 + 3.9;
    geo.setDrawRange(0, n);
    others.forEach((o) => (o.visible = false));
    points.visible = true;
    t = 0;
    dir = 1;
    state = "dusting";
    return true;
  };

  const undo = () => {
    if (state !== "dust" && state !== "dusting") return false;
    points.visible = true;
    dir = -1;
    state = "undoing";
    return true;
  };

  /** move the dust on; returns "dust" when it has all gone, "whole" when it is all back */
  const update = (dt) => {
    if (!dir) return null;
    t = Math.max(0, Math.min(end, t + dt * dir * (dir < 0 ? 1.6 : 1)));
    for (const ob of objects) ob.o.visible = t < ob.delay;
    for (let i = 0; i < n; i++) {
      const tau = t - delay[i];
      const j = i * 3;
      if (tau <= 0) {
        col[j] = col[j + 1] = col[j + 2] = 0;
        pos[j] = p0[j];
        pos[j + 1] = p0[j + 1];
        pos[j + 2] = p0[j + 2];
        continue;
      }
      const k = Math.max(0, 1 - tau / life[i]);
      const swirl = Math.sin(tau * 2.2 + i) * 0.35 * tau;
      pos[j] = p0[j] + vel[j] * tau + swirl;
      pos[j + 1] = p0[j + 1] + vel[j + 1] * tau + 0.18 * tau * tau;
      pos[j + 2] = p0[j + 2] + vel[j + 2] * tau + Math.cos(tau * 1.7 + i) * 0.3 * tau;
      const glow = k * k * 1.3;
      col[j] = base[j] * glow;
      col[j + 1] = base[j + 1] * glow;
      col[j + 2] = base[j + 2] * glow;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    if (dir > 0 && t >= end) {
      dir = 0;
      state = "dust";
      points.visible = false;
      return "dust";
    }
    if (dir < 0 && t <= 0) {
      dir = 0;
      state = "whole";
      points.visible = false;
      objects.forEach((ob) => (ob.o.visible = true));
      others.forEach((o) => (o.visible = true));
      return "whole";
    }
    return null;
  };

  return {
    snap,
    undo,
    update,
    get state() {
      return state;
    },
    /** put everything back at once (a restart) */
    reset() {
      objects.forEach((ob) => (ob.o.visible = true));
      others.forEach((o) => (o.visible = true));
      points.visible = false;
      dir = 0;
      t = 0;
      state = "whole";
    },
    points,
    dispose() {
      geo.dispose();
      mat.dispose();
      dot.dispose();
    },
  };
}
