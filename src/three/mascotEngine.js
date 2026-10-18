import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { clamp, createStage, damp, easeInOutCubic, prefersReducedMotion } from "./core";
import { BALL_CENTER, BALL_R, TUBE_R, buildFinModel } from "./logoModel";

/**
 * riff — the Fin logo as a character. The round node is its head (eyes, brows, mouth); two
 * arms with mitten hands grow from the last step, just under the head. It watches the cursor,
 * blinks, judges (squint, raised brow, hands on hips, chin stroke), talks (mouth synced to
 * the speech bubble) and plays gestures. Mascot.jsx decides what to say and when.
 */

const ORANGE = "#FF7A1B";

/* Expressions: eye openness, brows (y offset, angle), mouth (width, height, tilt), head tilt */
const MOODS = {
  neutral: { eye: 1, eyeS: 1, bl: [0, 0], br: [0, 0], mouth: [1, 0.012, 0], tilt: 0 },
  judge: { eye: 0.45, eyeS: 1, bl: [0.035, -0.25], br: [-0.012, 0.32], mouth: [0.75, 0.01, 0.22], tilt: 0.16 },
  happy: { eye: 0.7, eyeS: 1, bl: [0.025, 0.1], br: [0.025, -0.1], mouth: [1.35, 0.034, 0], tilt: -0.06 },
  surprised: { eye: 1.2, eyeS: 1.18, bl: [0.055, 0.12], br: [0.055, -0.12], mouth: [0.55, 0.05, 0], tilt: 0 },
};

/* Arm poses per side: shoulder out-swing, shoulder forward-swing, elbow bend (radians) */
const REST = { so: 0.35, sf: 0, eb: 0.3 };
const POSES = {
  rest: [REST, REST],
  hips: [{ so: 0.95, sf: 0, eb: -1.95 }, { so: 0.95, sf: 0, eb: -1.95 }],
  chin: [{ so: 0.95, sf: 0, eb: -1.95 }, { so: 0.55, sf: -0.75, eb: 2.75 }],
  wave: [REST, { so: 2.5, sf: -0.2, eb: 0.5 }],
  shrug: [{ so: 1.25, sf: -0.3, eb: 1.4 }, { so: 1.25, sf: -0.3, eb: 1.4 }],
  point: [REST, { so: 1.6, sf: -0.4, eb: 0.1 }],
  talk: [{ so: 0.55, sf: -0.2, eb: 0.9 }, { so: 0.6, sf: -0.25, eb: 1.0 }],
};

/** Places `obj` on the head sphere at (x, y) on its front, facing outward. */
function onSurface(obj, x, y, r, lift = 0) {
  const z = Math.sqrt(Math.max(0, r * r - x * x - y * y));
  const n = new Vector3(x, y, z).normalize();
  obj.position.copy(n).multiplyScalar(r + lift);
  obj.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n);
  return obj;
}

export function createMascot(canvas) {
  const stage = createStage(canvas, { fov: 26, z: 10.5 });
  const model = buildFinModel();
  const { root, body, inner, head, uniforms } = model;
  stage.scene.add(root);
  root.position.set(-0.2, -0.3, 0);
  uniforms.uDraw.value = 1;
  head.scale.setScalar(1.3); // a bigger head reads as a character and shows the face

  /* ---------- face ---------- */
  const dark = new MeshPhysicalMaterial({ color: 0x150904, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
  const white = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const sclera = new MeshPhysicalMaterial({ color: 0xfff4e8, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const sphere = new SphereGeometry(1, 20, 14);
  const face = new Group();
  head.add(face);

  // eyes: warm whites with dark pupils that track the cursor, and a catch-light
  const eyes = [-1, 1].map((side) => {
    const pivot = onSurface(new Group(), side * 0.1, 0.035, BALL_R, -0.012);
    const lid = new Group(); // scaled on y: blink, squint
    pivot.add(lid);
    const white_ = new Mesh(sphere, sclera);
    white_.scale.set(0.062, 0.08, 0.032);
    lid.add(white_);
    const pupil = new Group();
    pupil.position.z = 0.026;
    const iris = new Mesh(sphere, dark);
    iris.scale.set(0.034, 0.044, 0.014);
    pupil.add(iris);
    const shine = new Mesh(sphere, white);
    shine.scale.setScalar(0.011);
    shine.position.set(0.012, 0.017, 0.012);
    pupil.add(shine);
    lid.add(pupil);
    face.add(pivot);
    return { pivot, lid, pupil };
  });

  const brows = [-1, 1].map((side) => {
    const pivot = onSurface(new Group(), side * 0.11, 0.155, BALL_R, 0.004);
    const brow = new Mesh(sphere, dark);
    brow.scale.set(0.06, 0.013, 0.012);
    pivot.add(brow);
    face.add(pivot);
    return { pivot, brow, base: pivot.position.clone() };
  });

  const mouthPivot = onSurface(new Group(), 0, -0.115, BALL_R, -0.004);
  const mouth = new Mesh(sphere, dark);
  mouth.scale.set(0.065, 0.012, 0.02);
  mouthPivot.add(mouth);
  face.add(mouthPivot);

  /* ---------- arms ---------- */
  const skin = new MeshPhysicalMaterial({ color: ORANGE, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.14 });
  const upperGeo = new CylinderGeometry(0.05, 0.05, 0.44, 14);
  upperGeo.translate(0, -0.22, 0);
  const foreGeo = new CylinderGeometry(0.046, 0.046, 0.4, 14);
  foreGeo.translate(0, -0.2, 0);
  const shoulderY = BALL_CENTER[1] - 0.62;
  const arms = [-1, 1].map((side) => {
    const shoulder = new Group();
    shoulder.position.set(BALL_CENTER[0] + side * TUBE_R * 0.8, shoulderY, 0.06);
    const joint = new Mesh(sphere, skin);
    joint.scale.setScalar(0.07);
    shoulder.add(joint);
    shoulder.add(new Mesh(upperGeo, skin));
    const elbow = new Group();
    elbow.position.y = -0.44;
    const ej = new Mesh(sphere, skin);
    ej.scale.setScalar(0.055);
    elbow.add(ej);
    elbow.add(new Mesh(foreGeo, skin));
    const hand = new Mesh(sphere, skin);
    hand.scale.set(0.1, 0.11, 0.085);
    hand.position.y = -0.44;
    const thumb = new Mesh(sphere, skin);
    thumb.scale.set(0.035, 0.05, 0.035);
    thumb.position.set(-side * 0.085, -0.4, 0.03);
    elbow.add(hand, thumb);
    shoulder.add(elbow);
    inner.add(shoulder);
    return { side, shoulder, elbow, cur: { ...REST } };
  });

  /* ---------- state ---------- */
  const s = {
    t: 0,
    ptr: { x: 0.5, y: 0.4 },
    look: { x: 0, y: 0 },
    mood: "neutral",
    m: structuredClone(MOODS.neutral),
    gesture: "rest",
    gestureT: 0,
    gestureEnd: 0,
    talking: false,
    hop: -1,
    blinkAt: 2,
    blink: 0,
    pulse: -1,
    nextPulse: 5,
    excite: 0,
    move: null, // { dir: -1 | 0 | 1, fast } while Mascot.jsx carries riff across the screen
    turn: 0,
  };

  const mix = (a, b, k) => a + (b - a) * k;

  stage.setTick((dt) => {
    s.t += dt;
    const t = s.t;
    const still = prefersReducedMotion();
    const k = damp(6, dt);

    // gaze: the face slides over the head toward the cursor, the body follows a little
    s.look.x += (s.ptr.x - s.look.x) * damp(5, dt);
    s.look.y += (s.ptr.y - s.look.y) * damp(5, dt);
    face.rotation.y = s.look.x * 0.55;
    face.rotation.x = -s.look.y * 0.4;
    if (s.gesture !== "rest" && t > s.gestureEnd) s.gesture = "rest";

    // expression
    const target = MOODS[s.mood] ?? MOODS.neutral;
    const m = s.m;
    m.eye = mix(m.eye, target.eye, k);
    m.eyeS = mix(m.eyeS, target.eyeS, k);
    for (const key of ["bl", "br", "mouth"]) target[key].forEach((v, i) => (m[key][i] = mix(m[key][i], v, k)));
    m.tilt = mix(m.tilt, target.tilt, k);

    if (t > s.blinkAt) {
      s.blink = 0.14;
      s.blinkAt = t + 2.4 + Math.random() * 3;
    }
    s.blink = Math.max(0, s.blink - dt);
    const blink = s.blink > 0 ? 0.1 : 1;
    eyes.forEach(({ lid, pupil }) => {
      lid.scale.set(m.eyeS, m.eye * m.eyeS * blink, 1);
      pupil.position.x = clamp(s.ptr.x, -1, 1) * 0.022;
      pupil.position.y = clamp(s.ptr.y, -1, 1) * 0.026;
    });
    [m.bl, m.br].forEach(([dy, rot], i) => {
      const { pivot, base } = brows[i];
      pivot.position.set(base.x, base.y + dy, base.z);
      brows[i].brow.rotation.z = rot;
    });
    const talk = s.talking ? 0.5 + 0.5 * Math.sin(t * 22) * Math.sin(t * 7.3) : 0;
    mouth.scale.set(0.065 * m.mouth[0], m.mouth[1] + talk * 0.035, 0.02);
    mouthPivot.rotation.z = m.mouth[2];
    head.rotation.z = m.tilt + (s.mood === "judge" && !still ? Math.sin(t * 0.8) * 0.03 : 0);

    // arms
    const pose = POSES[s.talking && s.gesture === "rest" ? "talk" : s.gesture] ?? POSES.rest;
    arms.forEach((arm, i) => {
      const p = pose[i];
      const c = arm.cur;
      let so = p.so;
      let sf = p.sf;
      let eb = p.eb;
      if (s.gesture === "wave" && i === 1) eb += Math.sin(t * 13) * 0.55;
      if (s.gesture === "point" && i === 1) so = clamp(1.6 + Math.atan2(s.ptr.y, Math.max(0.2, s.ptr.x)) * 0.8, 0.6, 2.6);
      if (s.gesture === "shrug") so += Math.max(0, Math.sin(s.gestureT * 9)) * 0.15;
      if (s.talking && s.gesture === "rest") eb += Math.sin(t * 5 + i * 2) * 0.25;
      if (s.gesture === "chin" && i === 1) eb += Math.sin(t * 6) * 0.08; // stroking
      if (!still && s.gesture === "rest") so += Math.sin(t * 1.4 + i * Math.PI) * 0.05;
      if (s.move?.fast) {
        // dash: both arms swept back
        so = 0.75;
        sf = 1.1;
        eb = 0.25;
      } else if (s.move) {
        // walk: arms swing in opposite phase
        so = 0.45;
        sf = Math.sin(t * 13 + i * Math.PI) * 0.7;
        eb = 0.5;
      }
      c.so = mix(c.so, so, k);
      c.sf = mix(c.sf, sf, k);
      c.eb = mix(c.eb, eb, k);
      arm.shoulder.rotation.set(c.sf, 0, arm.side * c.so);
      arm.elbow.rotation.z = arm.side * c.eb;
    });
    s.gestureT += dt;

    // body: idle bob and sway, hop with a spin, squash on take-off and landing
    let y = still ? 0 : Math.sin(t * 1.6) * 0.04;
    let spin = 0;
    let squash = 0;
    if (s.hop >= 0) {
      s.hop += dt / 0.95;
      const p = s.hop;
      if (p >= 1) s.hop = -1;
      else {
        const air = clamp((p - 0.15) / 0.7, 0, 1);
        y += Math.sin(Math.PI * air) * 0.55;
        spin = easeInOutCubic(air) * Math.PI * 2;
        if (p < 0.15) squash = Math.sin((p / 0.15) * Math.PI) * 0.12;
        else if (p > 0.85) squash = Math.sin(((p - 0.85) / 0.15) * Math.PI) * 0.1;
      }
    }
    // travelling: turn toward the way it goes, lean into it; walk bounces, a dash stretches
    const mv = s.move;
    s.turn += ((mv ? mv.dir * 0.85 : 0) - s.turn) * damp(8, dt);
    let lean = -s.look.x * 0.08;
    let stretch = 0;
    if (mv && mv.fast) {
      lean = -mv.dir * 0.45;
      stretch = 0.12;
    } else if (mv) {
      y += Math.abs(Math.sin(t * 13)) * 0.2;
      lean = -mv.dir * 0.18;
    }
    root.position.y = -0.3 + y;
    root.rotation.y = s.look.x * (mv ? 0.1 : 0.35) + s.turn + spin + (still || mv ? 0 : Math.sin(t * 0.5) * 0.08);
    root.rotation.x = -s.look.y * 0.12;
    body.rotation.z += (lean - body.rotation.z) * damp(10, dt);
    body.scale.set(1 + squash * 0.6 + stretch, 1 - squash - stretch * 0.6, 1 + squash * 0.6);

    // light pulse from the square foot up to the head
    let ball = 0;
    if (s.pulse < 0 && !still && t > s.nextPulse) s.pulse = 0;
    if (s.pulse >= 0) {
      s.pulse += dt / 1.4;
      const p = s.pulse;
      uniforms.uHead.value = easeInOutCubic(clamp(p / 0.8, 0, 1));
      uniforms.uGlow.value = clamp(p / 0.08, 0, 1) * (p < 0.8 ? 1 : clamp(1 - (p - 0.8) / 0.2, 0, 1));
      ball = p > 0.78 ? 1.4 * clamp(1 - (p - 0.78) / 0.5, 0, 1) : 0;
      if (p >= 1.3) {
        s.pulse = -1;
        s.nextPulse = t + 8 + Math.random() * 6;
        uniforms.uGlow.value = 0;
      }
    }
    s.excite = Math.max(0, s.excite - dt * 1.2);
    uniforms.uBall.value = Math.max(ball, s.excite);
    model.syncHalo();
  });
  stage.start(); // always on screen; the stage still pauses while the tab is hidden

  return {
    /** Cursor direction from the character, -1..1 on each axis (y up). */
    pointer(x, y) {
      s.ptr.x = clamp(x, -1, 1);
      s.ptr.y = clamp(y, -1, 1);
    },
    /** neutral | judge | happy | surprised */
    mood(name) {
      if (MOODS[name]) s.mood = name;
    },
    /** rest | hips | chin | wave | shrug | point | hop, held for `secs` */
    gesture(name, secs = 2.2) {
      if (name === "hop") {
        if (s.hop < 0 && !prefersReducedMotion()) s.hop = 0;
        if (s.pulse < 0) s.pulse = 0;
        return;
      }
      if (!POSES[name]) return;
      s.gesture = name;
      s.gestureT = 0;
      s.gestureEnd = s.t + secs;
    },
    talk(on) {
      s.talking = on;
    },
    /** Travel animation on (dir: -1 left, 1 right, 0 straight up/down), or off with null. */
    move(dir, fast = false) {
      s.move = dir === null ? null : { dir, fast };
    },
    pulse() {
      if (s.pulse < 0) s.pulse = 0;
    },
    excite() {
      s.excite = 0.8;
    },
    dispose() {
      stage.setTick(null);
      [sphere, upperGeo, foreGeo].forEach((g) => g.dispose());
      [dark, white, sclera, skin].forEach((mat) => mat.dispose());
      model.dispose();
      stage.dispose();
    },
  };
}
