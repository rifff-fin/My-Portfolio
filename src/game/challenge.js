import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { canvasTexture, ORANGE } from "./kit";

/**
 * The game in the walk: time shards to collect along the path (some float high: jump for
 * them), five gold hourglasses hidden off it, and something in the way between most stops —
 * barrels rolling across, brass pendulums swinging, time rifts that pulse on and off, and
 * sweeping bars to jump — and boost pads that throw him forward. `update` reports what Riff
 * picked up, what hit him and which pad he ran over.
 */
export function buildChallenge({ scene, mats, curve, stations, block, glow, small }) {
  const length = curve.getLength();
  const uOf = (x, z) => {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i <= 600; i++) {
      const p = curve.getPointAt(i / 600);
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i / 600;
      }
    }
    return best;
  };
  const stopU = stations.map((s) => uOf(s.at[0], s.at[1]));
  const frameAt = (u) => {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const tan = new Vector2(t.x, t.z).normalize();
    return { p, tan, across: new Vector2(tan.y, -tan.x), heading: Math.atan2(t.x, t.z) };
  };
  const nearStop = (x, z, d) => stations.some((s) => (s.at[0] - x) ** 2 + (s.at[1] - z) ** 2 < d * d);

  /* ---------- time shards ---------- */
  const shards = [];
  const step = 2.7 / length;
  let k = 0;
  for (let u = 0.03; u < 0.985; u += step, k++) {
    const { p, across } = frameAt(u);
    const off = Math.sin(k * 0.9) * 1.1;
    const x = p.x + across.x * off;
    const z = p.z + across.y * off;
    if (nearStop(x, z, 2.6)) continue;
    const high = k % 6 === 3;
    shards.push({ x, z, y: high ? 1.85 : 0.75, value: high ? 20 : 10, got: false, phase: k * 0.7 });
  }
  const shardMat = new MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.3 });
  const shardMesh = new InstancedMesh(new OctahedronGeometry(0.2, 0), shardMat, shards.length);
  const haloMat = new MeshBasicMaterial({ map: glow, color: "#ffae5c", transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const haloMesh = new InstancedMesh(new PlaneGeometry(0.9, 0.9), haloMat, shards.length);
  shardMesh.castShadow = true;
  scene.add(shardMesh, haloMesh);

  // gold hourglasses, hidden a little off the path near the stops (+50 each)
  const hgProfile = [[0.02, 0], [0.16, 0.02], [0.17, 0.12], [0.05, 0.24], [0.17, 0.36], [0.16, 0.46], [0.02, 0.48]].map(([x, y]) => new Vector2(x, y));
  const hgGeo = new LatheGeometry(hgProfile, 16);
  const hiders = [1, 2, 4, 6, 7].map((i) => {
    const s = stations[i];
    const side = s.at[0] >= 0 ? 1 : -1;
    return { x: s.at[0] - side * 4.2, z: s.at[1] - 5.5 };
  });
  const hourglasses = hiders.map(({ x, z }, i) => {
    const m = new Mesh(hgGeo, mats.gold);
    m.position.set(x, 0.6, z);
    m.scale.setScalar(1.6);
    m.castShadow = true;
    const halo = new Mesh(new PlaneGeometry(1.6, 1.6), haloMat);
    halo.position.set(x, 1, z);
    scene.add(m, halo);
    return { m, halo, x, z, got: false, phase: i };
  });
  const totalShards = shards.length + hourglasses.length;

  /* ---------- obstacles ---------- */
  const obstacles = [];
  const stripes = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = "#1b1a19";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ff7a1b";
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 16 + h, 0);
      g.lineTo(x + h, 0);
      g.fill();
    }
  });
  const stripeMat = new MeshBasicMaterial({ map: stripes, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
  const lane = (f, w) => {
    const m = new Mesh(new PlaneGeometry(w, 1.4), stripeMat);
    m.rotation.set(-Math.PI / 2, 0, -f.heading + Math.PI / 2);
    m.position.set(f.p.x, 0.02, f.p.z);
    scene.add(m);
  };
  const wood = new MeshStandardMaterial({ color: "#3a2a1f", roughness: 0.8 });

  const barrel = (u, phase, speed) => {
    const f = frameAt(u);
    lane(f, 10);
    const g = new Group();
    const body = new Mesh(new CylinderGeometry(0.5, 0.5, 1.2, 18), wood);
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    g.add(body);
    [-0.4, 0, 0.4].forEach((x) => {
      const band = new Mesh(new TorusGeometry(0.5, 0.04, 6, 24), mats.orange);
      band.rotation.y = Math.PI / 2;
      band.position.x = x;
      g.add(band);
    });
    scene.add(g);
    obstacles.push({ kind: "barrel", f, g, body, phase, speed, prev: 0 });
  };

  const pendulum = (u, phase) => {
    const f = frameAt(u);
    const frame = new Group();
    frame.position.set(f.p.x, 0, f.p.z);
    frame.rotation.y = f.heading;
    const post = new BoxGeometry(0.22, 5.8, 0.22);
    [-3, 3].forEach((x) => {
      const m = new Mesh(post, mats.brass);
      m.position.set(x, 2.9, 0);
      m.castShadow = true;
      frame.add(m);
    });
    const bar = new Mesh(new BoxGeometry(6.4, 0.24, 0.26), mats.brass);
    bar.position.y = 5.8;
    frame.add(bar);
    const swing = new Group();
    swing.position.y = 5.7;
    frame.add(swing);
    const rod = new Mesh(new BoxGeometry(0.07, 4.6, 0.07), mats.brass);
    rod.position.y = -2.3;
    swing.add(rod);
    const bob = new Mesh(new CylinderGeometry(0.78, 0.78, 0.26, 32), mats.gold);
    bob.rotation.x = Math.PI / 2;
    bob.position.y = -4.6;
    bob.castShadow = true;
    swing.add(bob);
    const face = new Mesh(new TorusGeometry(0.6, 0.04, 8, 36), mats.orange);
    face.position.set(0, -4.6, 0.14);
    swing.add(face);
    scene.add(frame);
    [-3, 3].forEach((x) => block(f.p.x + f.across.x * x, f.p.z + f.across.y * x, 0.3));
    obstacles.push({ kind: "pendulum", f, swing, phase, prev: 0 });
  };

  const rift = (u, phase) => {
    const f = frameAt(u);
    const g = new Group();
    g.position.set(f.p.x, 0, f.p.z);
    g.rotation.y = f.heading;
    [-2.5, 2.5].forEach((x) => {
      const m = new Mesh(new BoxGeometry(0.3, 2.6, 0.3), mats.stone);
      m.position.set(x, 1.3, 0);
      m.castShadow = true;
      g.add(m);
      const cap = new Mesh(new BoxGeometry(0.36, 0.12, 0.36), mats.orange);
      cap.position.set(x, 2.65, 0);
      g.add(cap);
    });
    const mat = new MeshBasicMaterial({ color: "#ff8a3d", transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false });
    const sheet = new Mesh(new PlaneGeometry(4.7, 2.4), mat);
    sheet.position.y = 1.25;
    g.add(sheet);
    scene.add(g);
    [-2.5, 2.5].forEach((x) => block(f.p.x + f.across.x * x, f.p.z + f.across.y * x, 0.3));
    obstacles.push({ kind: "rift", f, mat, phase });
  };

  const sweeper = (u, phase, speed) => {
    const f = frameAt(u);
    lane(f, 7);
    const post = new Mesh(new CylinderGeometry(0.2, 0.26, 0.9, 12), mats.stone);
    post.position.set(f.p.x, 0.45, f.p.z);
    post.castShadow = true;
    const arm = new Group();
    arm.position.set(f.p.x, 0.36, f.p.z);
    const bar = new Mesh(new BoxGeometry(6.4, 0.16, 0.2), mats.orange);
    bar.castShadow = true;
    arm.add(bar);
    scene.add(post, arm);
    block(f.p.x, f.p.z, 0.3);
    obstacles.push({ kind: "sweeper", f, arm, phase, speed });
  };

  // between the stops (none between the journey stop and the next: that is the time doors)
  const mid = (a, b, w = 0.5) => stopU[a] + (stopU[b] - stopU[a]) * w;
  barrel(mid(0, 1, 0.55), 0, 1.15);
  pendulum(mid(1, 2), 0.5);
  rift(mid(2, 3), 0);
  sweeper(mid(4, 5), 0, 2);
  pendulum(mid(5, 6, 0.35), 0);
  pendulum(mid(5, 6, 0.68), 1.6);
  rift(mid(6, 7, 0.35), 0.4);
  rift(mid(6, 7, 0.65), 1.8);
  barrel(mid(7, 8, 0.28), 1, 1.35);
  if (!small) sweeper(mid(7, 8, 0.55), 1, 2.3);
  else barrel(mid(7, 8, 0.55), 2.2, 1.2);

  /* ---------- boost pads: orange chevrons on the path; run over one for a burst of speed ---------- */
  const chevrons = canvasTexture(128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#ffb067";
    g.lineWidth = 16;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let y = 40; y < h; y += 96) {
      g.beginPath();
      g.moveTo(18, y + 44);
      g.lineTo(w / 2, y);
      g.lineTo(w - 18, y + 44);
      g.stroke();
    }
  });
  chevrons.wrapT = RepeatWrapping;
  chevrons.repeat.set(1, 2);
  const padMat = new MeshBasicMaterial({ map: chevrons, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const padBase = new MeshBasicMaterial({ color: "#3a1d08", transparent: true, opacity: 0.85, depthWrite: false });
  const pads = [];
  const pad = (u) => {
    const f = frameAt(u);
    const base = new Mesh(new PlaneGeometry(1.7, 2.6), padBase);
    const top = new Mesh(new PlaneGeometry(1.5, 2.4), padMat);
    [base, top].forEach((m, i) => {
      m.rotation.set(-Math.PI / 2, 0, f.heading + Math.PI);
      m.position.set(f.p.x, 0.025 + i * 0.005, f.p.z);
      scene.add(m);
    });
    pads.push({ f, last: -9 });
  };
  pad(mid(0, 1, 0.25));
  pad(mid(2, 3, 0.25));
  pad(mid(4, 5, 0.78));
  pad(mid(5, 6, 0.88));
  pad(mid(7, 8, 0.82));

  /* ---------- per frame ---------- */
  const m4 = new Matrix4();
  const q = new Quaternion();
  const v = new Vector3();
  const one = new Vector3(1, 1, 1);
  const zero = new Vector3(0, 0, 0);

  const update = (t, camera, player) => {
    const events = [];
    // shards spin and bob; walking into one picks it up
    shards.forEach((s, i) => {
      if (!s.got && Math.hypot(player.x - s.x, player.z - s.z) < 0.85 && Math.abs(player.y + 0.8 - s.y) < 1.0) {
        s.got = true;
        events.push({ type: "shard", value: s.value, high: s.value > 10 });
      }
      const y = s.y + Math.sin(t * 2.2 + s.phase) * 0.12;
      v.set(s.x, y, s.z);
      q.setFromAxisAngle(new Vector3(0, 1, 0), t * 2 + s.phase);
      m4.compose(v, q, s.got ? zero : one);
      shardMesh.setMatrixAt(i, m4);
      m4.compose(v, camera.quaternion, s.got ? zero : one);
      haloMesh.setMatrixAt(i, m4);
    });
    shardMesh.instanceMatrix.needsUpdate = true;
    haloMesh.instanceMatrix.needsUpdate = true;
    hourglasses.forEach((h) => {
      h.m.visible = h.halo.visible = !h.got;
      if (h.got) return;
      h.m.rotation.y = t * 1.2 + h.phase;
      h.m.position.y = 0.55 + Math.sin(t * 1.8 + h.phase) * 0.1;
      h.halo.quaternion.copy(camera.quaternion);
      if (Math.hypot(player.x - h.x, player.z - h.z) < 1.0) {
        h.got = true;
        events.push({ type: "shard", value: 50, bonus: true });
      }
    });

    // boost pads
    chevrons.offset.y = -t * 1.6;
    for (const pd of pads) {
      const rx = player.x - pd.f.p.x;
      const rz = player.z - pd.f.p.z;
      if (Math.abs(rx * pd.f.tan.x + rz * pd.f.tan.y) < 1.2 && Math.abs(rx * pd.f.across.x + rz * pd.f.across.y) < 0.9 && player.y < 0.6 && t - pd.last > 1.5) {
        pd.last = t;
        events.push({ type: "boost", dx: pd.f.tan.x, dz: pd.f.tan.y });
      }
    }

    // obstacles move; touching one hits Riff
    for (const o of obstacles) {
      const { f } = o;
      if (o.kind === "barrel") {
        const off = 4.4 * Math.sin(t * o.speed + o.phase);
        const vel = Math.cos(t * o.speed + o.phase);
        const x = f.p.x + f.across.x * off;
        const z = f.p.z + f.across.y * off;
        o.g.position.set(x, 0.5, z);
        o.g.rotation.set(0, f.heading + Math.PI / 2, 0);
        o.body.rotation.x = -off / 0.5;
        if (Math.hypot(player.x - x, player.z - z) < 0.95 && player.y < 0.85) {
          events.push({ type: "hit", dx: f.across.x * Math.sign(vel), dz: f.across.y * Math.sign(vel) });
        }
      } else if (o.kind === "pendulum") {
        const th = 1.05 * Math.sin(t * 1.7 + o.phase);
        const w = Math.cos(t * 1.7 + o.phase);
        o.swing.rotation.z = th;
        const lat = Math.sin(th) * 4.6;
        const by = 5.7 - Math.cos(th) * 4.6;
        // the swing turns about the path's direction, so the bob moves along `across`
        const bx = f.p.x + f.across.x * lat;
        const bz = f.p.z + f.across.y * lat;
        const d = Math.hypot(player.x - bx, player.z - bz, player.y + 0.8 - by);
        if (d < 1.15) events.push({ type: "hit", dx: f.across.x * Math.sign(w), dz: f.across.y * Math.sign(w) });
      } else if (o.kind === "rift") {
        const cyc = (t + o.phase) % 3;
        const on = cyc < 1.5;
        const warn = cyc > 2.45;
        o.mat.opacity = on ? 0.7 + 0.15 * Math.sin(t * 30) : warn ? (Math.sin(t * 40) > 0 ? 0.35 : 0.05) : 0.06;
        if (on) {
          const rx = player.x - f.p.x;
          const rz = player.z - f.p.z;
          const along = rx * f.tan.x + rz * f.tan.y;
          const lateral = rx * f.across.x + rz * f.across.y;
          if (Math.abs(along) < 0.45 && Math.abs(lateral) < 2.3 && player.y < 2.3) {
            const s = along >= 0 ? 1 : -1;
            events.push({ type: "hit", dx: f.tan.x * s, dz: f.tan.y * s });
          }
        }
      } else if (o.kind === "sweeper") {
        const a = t * o.speed + o.phase;
        o.arm.rotation.y = a;
        // the bar is along local x: world direction (cos a, −sin a)
        const ux = Math.cos(a);
        const uz = -Math.sin(a);
        const rx = player.x - f.p.x;
        const rz = player.z - f.p.z;
        const along = Math.max(-3.2, Math.min(3.2, rx * ux + rz * uz));
        const dx = rx - ux * along;
        const dz = rz - uz * along;
        const d = Math.hypot(dx, dz);
        if (d < 0.45 && player.y < 0.5) {
          const sgn = along >= 0 ? 1 : -1; // pushed the way the bar is turning
          events.push({ type: "hit", dx: uz * sgn, dz: -ux * sgn });
        }
      }
    }
    return events;
  };

  return {
    totalShards,
    update,
    totalHourglasses: hourglasses.length,
    reset() {
      shards.forEach((s) => (s.got = false));
      hourglasses.forEach((h) => (h.got = false));
      pads.forEach((pd) => (pd.last = -9));
    },
  };
}
