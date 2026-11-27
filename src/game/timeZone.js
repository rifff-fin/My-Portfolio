import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Points,
  ShaderMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { canvasTexture, CREAM, glowTexture, textPlane } from "./kit";

const GREEN = new Color("#74ffb0");
const GOLD = new Color("#ffd27a");

/**
 * The timeline stop, built as a realm at the end of time: a tree of glowing, branching
 * timelines grows out of a stone throne; a clock dial turns on the ground; clocks showing the
 * real time in Dhaka float around it; then six orange time doors stand across the path, one
 * per milestone — walk through one and its year comes up.
 */
export function buildTimeZone({ scene, mats, station, nextStation, curve, block, small }) {
  const [ax, az] = station.at;
  const side = ax >= 0 ? 1 : -1;
  const cx = ax + side * 7.5; // the tree and the throne, off the path
  const cz = az - 2.5;
  const disposables = [];

  /* ---------- the tree of timelines ---------- */
  const strandMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: GREEN }, uB: { value: GOLD } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uA;
      uniform vec3 uB;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        float along = vUv.x;
        float pulse = smoothstep(0.9, 1.0, fract(along * 2.2 - uTime * 0.32 + vSeed));
        vec3 c = mix(uA, uB, smoothstep(0.2, 1.0, along) * 0.7 + pulse * 0.3);
        float glow = 0.55 + pulse * 1.8;
        float fade = smoothstep(1.0, 0.86, along);
        gl_FragColor = vec4(c * glow * fade, 1.0);
      }
    `,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  disposables.push(strandMat);

  const rnd = (() => {
    let s = 11;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  })();
  const tips = [];
  const STRANDS = small ? 18 : 28;
  const tree = new Group();
  tree.position.set(cx, 0, cz - 0.9);
  for (let i = 0; i < STRANDS; i++) {
    const a = (i / STRANDS) * Math.PI * 2 + rnd() * 0.4;
    const reach = 2 + rnd() * 4.2;
    const top = 5 + rnd() * 4.5;
    const fork = 1.8 + rnd() * 1.2;
    const pts = [
      new Vector3((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25),
      new Vector3((rnd() - 0.5) * 0.3, fork, (rnd() - 0.5) * 0.3),
      new Vector3(Math.cos(a) * reach * 0.35, fork + (top - fork) * 0.4, Math.sin(a) * reach * 0.35),
      new Vector3(Math.cos(a + 0.4) * reach * 0.75, fork + (top - fork) * 0.8, Math.sin(a + 0.4) * reach * 0.75),
      new Vector3(Math.cos(a + 0.7) * reach, top, Math.sin(a + 0.7) * reach),
    ];
    const curveT = new CatmullRomCurve3(pts);
    const geo = new TubeGeometry(curveT, 48, 0.03 + rnd() * 0.05, 5, false);
    const seed = new Float32Array(geo.attributes.position.count).fill(rnd() * 10);
    geo.setAttribute("aSeed", new BufferAttribute(seed, 1));
    const strand = new Mesh(geo, strandMat);
    strand.frustumCulled = false;
    tree.add(strand);
    tips.push(pts[4].clone());
  }
  const trunk = new Mesh(new CylinderGeometry(0.16, 0.26, 2.2, 10, 1, true), strandMat);
  const trunkSeed = new Float32Array(trunk.geometry.attributes.position.count).fill(0.5);
  trunk.geometry.setAttribute("aSeed", new BufferAttribute(trunkSeed, 1));
  trunk.position.y = 1.1;
  tree.add(trunk);
  scene.add(tree);

  // light at the branch tips
  const glow = glowTexture();
  const tipMat = new MeshBasicMaterial({ map: glow, color: GOLD, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const tipSprites = tips.map((p) => {
    const m = new Mesh(new PlaneGeometry(0.9, 0.9), tipMat);
    m.position.copy(p).add(tree.position);
    scene.add(m);
    return m;
  });
  const light = new PointLight(new Color("#9dffc4"), 14, 16, 1.6);
  light.position.set(cx, 3.2, cz - 0.9);
  scene.add(light);

  // golden motes rising through the tree
  const M = small ? 90 : 160;
  const mp = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    const a = rnd() * 6.28;
    const rr = rnd() * 4.5;
    mp[i * 3] = cx + Math.cos(a) * rr;
    mp[i * 3 + 1] = rnd() * 9;
    mp[i * 3 + 2] = cz - 0.9 + Math.sin(a) * rr;
  }
  const moteGeo = new BufferGeometry();
  moteGeo.setAttribute("position", new BufferAttribute(mp, 3));
  const moteMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vA;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.35 + fract(p.x * 3.1) * 0.5), 9.0);
        vA = smoothstep(0.0, 1.0, p.y) * smoothstep(9.0, 6.5, p.y);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 90.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA;
        gl_FragColor = vec4(vec3(1.0, 0.85, 0.5) * a, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const motes = new Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  /* ---------- the throne at the end of time ---------- */
  const throne = new Group();
  throne.position.set(cx, 0, cz);
  const add = (geo, m, x, y, z, parent = throne) => {
    const o = new Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  add(new BoxGeometry(3.2, 0.25, 2.4), mats.stone, 0, 0.125, 0.3);
  add(new BoxGeometry(2.6, 0.25, 1.9), mats.stone, 0, 0.375, 0.15);
  add(new BoxGeometry(2.0, 0.25, 1.5), mats.stone, 0, 0.625, 0);
  add(new BoxGeometry(1.5, 0.35, 1.1), mats.stone, 0, 0.92, -0.05);
  add(new BoxGeometry(1.6, 3.4, 0.28), mats.stone, 0, 2.4, -0.55);
  add(new BoxGeometry(0.22, 0.6, 1.1), mats.stone, -0.85, 1.25, -0.05);
  add(new BoxGeometry(0.22, 0.6, 1.1), mats.stone, 0.85, 1.25, -0.05);
  // gold trim and an emblem like a clock at the top of the back
  add(new BoxGeometry(1.7, 0.06, 0.32), mats.gold, 0, 4.1, -0.55);
  add(new BoxGeometry(0.06, 3.4, 0.32), mats.gold, -0.83, 2.4, -0.55);
  add(new BoxGeometry(0.06, 3.4, 0.32), mats.gold, 0.83, 2.4, -0.55);
  const emblem = add(new TorusGeometry(0.42, 0.05, 10, 40), mats.gold, 0, 3.4, -0.38);
  emblem.castShadow = false;
  const emblemHand = add(new BoxGeometry(0.04, 0.34, 0.04), mats.gold, 0, 3.4, -0.36);
  emblemHand.geometry.translate(0, 0.15, 0);
  throne.rotation.y = side > 0 ? -0.5 : 0.5; // turned toward the path
  scene.add(throne);
  block(cx, cz, 1.7);

  // the dial on the ground
  const dial = new Mesh(
    new CircleGeometry(5.2, 64),
    new MeshBasicMaterial({
      map: canvasTexture(1024, 1024, (g, w) => {
        const c = w / 2;
        g.clearRect(0, 0, w, w);
        g.strokeStyle = "rgba(255,210,122,0.85)";
        g.lineWidth = 6;
        [0.97, 0.78, 0.5].forEach((k) => {
          g.beginPath();
          g.arc(c, c, c * k, 0, Math.PI * 2);
          g.stroke();
        });
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2;
          const r1 = c * (i % 5 ? 0.92 : 0.86);
          g.lineWidth = i % 5 ? 3 : 8;
          g.beginPath();
          g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
          g.lineTo(c + Math.cos(a) * c * 0.97, c + Math.sin(a) * c * 0.97);
          g.stroke();
        }
        g.fillStyle = "rgba(255,210,122,0.9)";
        g.font = "italic 400 70px 'Instrument Serif', serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        ["XII", "III", "VI", "IX"].forEach((s, i) => {
          const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
          g.fillText(s, c + Math.cos(a) * c * 0.64, c + Math.sin(a) * c * 0.64);
        });
      }),
      transparent: true,
      opacity: 0.55,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  dial.rotation.x = -Math.PI / 2;
  dial.position.set(cx, 0.025, cz - 0.4);
  scene.add(dial);

  // an hourglass beside the throne
  const hg = new Group();
  hg.position.set(cx - side * 2.6, 0, cz + 1.2);
  add(new CylinderGeometry(0.62, 0.62, 0.1, 24), mats.brass, 0, 0.05, 0, hg);
  add(new CylinderGeometry(0.62, 0.62, 0.1, 24), mats.brass, 0, 2.05, 0, hg);
  [0, 2.09, 4.19].forEach((a) => add(new CylinderGeometry(0.035, 0.035, 2, 6), mats.brass, Math.cos(a) * 0.55, 1.05, Math.sin(a) * 0.55, hg));
  const profile = [
    [0.02, 0.1], [0.45, 0.12], [0.5, 0.45], [0.3, 0.85], [0.06, 1.05], [0.3, 1.25], [0.5, 1.65], [0.45, 1.98], [0.02, 2.0],
  ].map(([x, y]) => new Vector2(x, y));
  const glass = new Mesh(new LatheGeometry(profile, 28), new MeshStandardMaterial({ color: "#cfe9ff", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: DoubleSide, depthWrite: false }));
  hg.add(glass);
  const sandTop = add(new ConeGeometry(0.36, 0.42, 24), mats.orange, 0, 1.3, 0, hg);
  sandTop.rotation.x = Math.PI;
  add(new ConeGeometry(0.42, 0.38, 24), mats.orange, 0, 0.31, 0, hg);
  scene.add(hg);
  block(hg.position.x, hg.position.z, 0.7);

  /* ---------- clocks showing the time in Dhaka ---------- */
  const faceTex = canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#f1e6d2";
    g.beginPath();
    g.arc(c, c, c - 4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#b98a3e";
    g.lineWidth = 10;
    g.stroke();
    g.fillStyle = "#1d1b19";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.save();
      g.translate(c + Math.cos(a) * c * 0.78, c + Math.sin(a) * c * 0.78);
      g.rotate(a);
      g.fillRect(-10, -3, 20, 6);
      g.restore();
    }
  });
  const clocks = [];
  const CLOCKS = small ? 4 : 6;
  for (let i = 0; i < CLOCKS; i++) {
    const g = new Group();
    const face = new Mesh(new CircleGeometry(0.55, 40), new MeshBasicMaterial({ map: faceTex, side: DoubleSide, toneMapped: false }));
    g.add(face);
    const rim = new Mesh(new TorusGeometry(0.56, 0.045, 8, 40), mats.brass);
    g.add(rim);
    const mk = (len, w, color) => {
      const h = new Mesh(new BoxGeometry(w, len, 0.02), new MeshBasicMaterial({ color, toneMapped: false }));
      h.geometry.translate(0, len / 2, 0.015);
      g.add(h);
      return h;
    };
    const hour = mk(0.28, 0.05, "#1d1b19");
    const min = mk(0.4, 0.035, "#1d1b19");
    const sec = mk(0.44, 0.015, "#ff7a1b");
    const a = (i / CLOCKS) * Math.PI * 2;
    const base = new Vector3(cx + Math.cos(a) * 4.2, 3 + (i % 3) * 1.3, cz - 0.9 + Math.sin(a) * 3.2);
    g.position.copy(base);
    scene.add(g);
    clocks.push({ g, hour, min, sec, base, phase: i * 1.3 });
  }

  /* ---------- the time doors: one per milestone, across the path to the next stop ---------- */
  const doorMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p * vec2(1.0, 0.8));
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 + r * 18.0 - uTime * 3.0) * 0.5 + 0.5;
        float edge = smoothstep(0.5, 0.36, abs(p.x)) * smoothstep(0.5, 0.38, abs(p.y));
        vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.8, 0.45), swirl * (1.0 - r));
        float alpha = (0.35 + 0.4 * swirl) * edge;
        gl_FragColor = vec4(c * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  disposables.push(doorMat);
  const doors = [];
  // find the stretch of path between this stop and the next
  const [bx, bz] = nextStation.at;
  let tA = 0;
  let tB = 1;
  let dA = Infinity;
  let dB = Infinity;
  for (let i = 0; i <= 400; i++) {
    const t = i / 400;
    const p = curve.getPointAt(t);
    const da = Math.hypot(p.x - ax, p.z - az);
    const db = Math.hypot(p.x - bx, p.z - bz);
    if (da < dA) {
      dA = da;
      tA = t;
    }
    if (db < dB) {
      dB = db;
      tB = t;
    }
  }
  station.milestones.forEach(([year, what], i) => {
    const t = tA + ((tB - tA) * (i + 0.8)) / (station.milestones.length + 0.6);
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const g = new Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.atan2(tan.x, tan.z);
    const post = new BoxGeometry(0.2, 3.1, 0.2);
    add(post, mats.brass, -1.75, 1.55, 0, g);
    add(post, mats.brass, 1.75, 1.55, 0, g);
    add(new BoxGeometry(3.7, 0.22, 0.24), mats.brass, 0, 3.15, 0, g);
    const portal = new Mesh(new PlaneGeometry(3.3, 2.95), doorMat);
    portal.position.y = 1.5;
    g.add(portal);
    const plate = textPlane(
      canvasTexture(512, 160, (c, w, h) => {
        c.fillStyle = "#1d1b19";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ff7a1b";
        c.font = "500 30px 'JetBrains Mono', monospace";
        c.fillText(`DOOR ${String(i + 1).padStart(2, "0")}`, 24, 50);
        c.fillStyle = CREAM;
        c.font = "500 74px Archivo, sans-serif";
        c.fillText(year, 24, 128);
      }),
      1.6,
      0.5
    );
    plate.position.set(0, 3.62, 0);
    plate.rotation.y = Math.PI; // facing you as you come up the path
    g.add(plate);
    scene.add(g);
    // the posts are solid; the doorway is open
    const nx = Math.cos(g.rotation.y);
    const nz = -Math.sin(g.rotation.y);
    block(p.x + nx * 1.75, p.z + nz * 1.75, 0.25);
    block(p.x - nx * 1.75, p.z - nz * 1.75, 0.25);
    doors.push({ at: new Vector2(p.x, p.z), tan: new Vector2(tan.x, tan.z).normalize(), across: new Vector2(nx, nz), year, what, last: 0, side: 0 });
  });

  return {
    centre: new Vector2(cx, cz),
    update(t, camera, player) {
      strandMat.uniforms.uTime.value = t;
      moteMat.uniforms.uTime.value = t;
      doorMat.uniforms.uTime.value = t;
      dial.rotation.z = t * 0.03;
      light.intensity = 12 + Math.sin(t * 1.3) * 3;
      tipSprites.forEach((s, i) => {
        s.quaternion.copy(camera.quaternion);
        s.scale.setScalar(0.8 + 0.35 * Math.sin(t * 2 + i));
      });
      // Dhaka time (GMT+6) on every clock
      const now = new Date();
      const secs = (now.getUTCHours() + 6) * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds() + now.getUTCMilliseconds() / 1000;
      clocks.forEach((c) => {
        c.g.position.set(c.base.x, c.base.y + Math.sin(t * 0.8 + c.phase) * 0.25, c.base.z);
        c.g.rotation.y = Math.sin(t * 0.3 + c.phase) * 0.6;
        c.hour.rotation.z = -((secs / 43200) % 1) * Math.PI * 2;
        c.min.rotation.z = -((secs / 3600) % 1) * Math.PI * 2;
        c.sec.rotation.z = -((secs / 60) % 1) * Math.PI * 2;
      });
      emblemHand.rotation.z = -t * 0.5;
      // walking through a door brings up its milestone
      const events = [];
      for (const d of doors) {
        const rx = player.x - d.at.x;
        const rz = player.z - d.at.y;
        const along = rx * d.tan.x + rz * d.tan.y;
        const lateral = Math.abs(rx * d.across.x + rz * d.across.y);
        const s = Math.sign(along);
        if (lateral < 1.6 && Math.abs(along) < 1.2 && d.side && s !== d.side && t - d.last > 1.2) {
          d.last = t;
          events.push({ type: "door", year: d.year, what: d.what });
        }
        d.side = s || d.side;
      }
      return events;
    },
    near(player) {
      return Math.hypot(player.x - cx, player.z - cz) < 10;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
