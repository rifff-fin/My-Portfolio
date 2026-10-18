import { CORNER_ARCS } from "../brand/finLogo";
import {
  clamp,
  createStage,
  damp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  prefersReducedMotion,
} from "./core";
import { buildFinModel } from "./logoModel";

/**
 * The Fin Projukti logo as a hero object: it builds itself when it first comes into view,
 * sends a light pulse up its steps every few seconds, turns toward the cursor, can be dragged
 * to spin, and — with setStep(i) — lights the climb up to one of the four process corners.
 */
export function createShowcase(canvas) {
  const reduced = prefersReducedMotion();
  const stage = createStage(canvas, { fov: 30, z: 8.6 });
  const model = buildFinModel();
  const { root, foot, head, uniforms } = model;
  stage.scene.add(root);

  const s = {
    t: 0,
    intro: reduced ? 1 : 0,
    started: false,
    pointer: { x: 0, y: 0 },
    look: { x: 0, y: 0 },
    spin: 0,
    spinVel: 0,
    drag: null,
    step: -1,
    head: 0,
    fill: 0,
    corners: [0, 0, 0, 0],
    pulseT: -1,
    nextPulse: 2.2,
  };
  if (reduced) uniforms.uDraw.value = 1;
  else {
    uniforms.uDraw.value = 0;
    foot.scale.setScalar(0.001);
    head.scale.setScalar(0.001);
  }

  const onDown = (e) => {
    s.drag = { x: e.clientX, spin: s.spin, t: performance.now() };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!s.drag) return;
    const next = s.drag.spin + (e.clientX - s.drag.x) * 0.012;
    const now = performance.now();
    s.spinVel = ((next - s.spin) / Math.max(1, now - s.drag.t)) * 16;
    s.drag.t = now;
    s.spin = next;
  };
  const onUp = () => (s.drag = null);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  function tick(dt) {
    s.t += dt;
    const t = s.t;

    if (s.intro < 1 && s.started) {
      s.intro = Math.min(1, s.intro + dt / 2.2);
      const p = s.intro;
      foot.scale.setScalar(Math.max(0.001, easeOutBack(clamp(p / 0.18, 0, 1))));
      uniforms.uDraw.value = easeOutCubic(clamp((p - 0.1) / 0.62, 0, 1));
      head.scale.setScalar(Math.max(0.001, easeOutBack(clamp((p - 0.7) / 0.25, 0, 1), 2)));
      if (p >= 1) s.pulseT = 0;
    }

    // rotation: idle sway + cursor + drag inertia
    if (!s.drag) {
      s.spinVel *= Math.pow(0.04, dt);
      s.spin += s.spinVel;
      s.spin *= Math.pow(0.35, dt); // ease back to facing front
    }
    const k = damp(4, dt);
    s.look.x += (s.pointer.x - s.look.x) * k;
    s.look.y += (s.pointer.y - s.look.y) * k;
    const still = prefersReducedMotion();
    const sway = still ? 0 : Math.sin(t * 0.45) * 0.38;
    root.rotation.y = sway + s.look.x * 0.55 + s.spin;
    root.rotation.x = -s.look.y * 0.18;
    root.position.y = still ? 0 : Math.sin(t * 0.9) * 0.07;

    // light: a selected process step holds the node at its corner; otherwise pulse
    if (s.intro >= 1) {
      if (s.step >= 0) {
        const goal = CORNER_ARCS[s.step];
        s.head += (goal - s.head) * damp(5, dt);
        s.fill += (goal - s.fill) * damp(5, dt);
        uniforms.uHead.value = s.head;
        uniforms.uGlow.value += (1 - uniforms.uGlow.value) * damp(6, dt);
        uniforms.uFill.value = 1;
        uniforms.uBall.value += (0 - uniforms.uBall.value) * damp(6, dt);
        s.pulseT = -1;
      } else {
        uniforms.uFill.value += (0 - uniforms.uFill.value) * damp(4, dt);
        if (s.pulseT < 0 && t > s.nextPulse) s.pulseT = 0;
        if (s.pulseT >= 0) {
          s.pulseT += dt / 1.8;
          const p = s.pulseT;
          s.head = easeInOutCubic(clamp(p / 0.82, 0, 1));
          uniforms.uHead.value = s.head;
          uniforms.uGlow.value =
            clamp(p / 0.08, 0, 1) * (p < 0.82 ? 1 : clamp(1 - (p - 0.82) / 0.18, 0, 1));
          uniforms.uBall.value = p > 0.8 ? 2.2 * clamp(1 - (p - 0.8) / 0.55, 0, 1) : 0;
          if (p >= 1.35) {
            s.pulseT = -1;
            s.nextPulse = t + 2.4;
            uniforms.uGlow.value = 0;
            uniforms.uBall.value = 0;
          }
        } else {
          uniforms.uGlow.value += (0 - uniforms.uGlow.value) * damp(6, dt);
        }
      }
      const c = uniforms.uCorners.value;
      const lit = (i) => (s.step >= i ? 1 : 0);
      s.corners = s.corners.map((v, i) => v + (lit(i) - v) * damp(6, dt));
      c.set(...s.corners);
    }
    model.syncHalo();
  }

  stage.setTick(tick);

  return {
    /** Normalised pointer, -1..1 relative to the canvas centre. */
    pointer(nx, ny) {
      s.pointer.x = clamp(nx, -1, 1);
      s.pointer.y = clamp(ny, -1, 1);
    },
    setStep(i) {
      s.step = i;
    },
    setActive(on) {
      if (on) s.started = true;
      stage.setActive(on);
    },
    dispose() {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      stage.setTick(null);
      model.dispose();
      stage.dispose();
    },
  };
}
