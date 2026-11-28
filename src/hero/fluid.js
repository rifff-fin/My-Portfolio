/*
 * LIQUID INK — the landing's artwork: a real-time fluid simulation on the GPU (stable fluids:
 * advection, vorticity confinement, a pressure solve; after Jos Stam, in the manner of Pavel
 * Dobryakov's WebGL fluid), raw WebGL2, no library.
 *
 * Two inks share one velocity field: orange (the dye's red channel) pours in from the left,
 * obsidian black (green channel) from the right; where they meet they fold into each other.
 * The emitters wander and pulse on their own clock, so it never loops. The display lights the
 * surface: a normal from the inks' height, a slowly travelling light, warm speculars on the
 * orange, a cool rim on the black.
 *
 * Forces: the pointer (or a finger) pushes the fluid where it moves, harder the faster it
 * goes; scrolling pushes it down, by the scroll's speed. `progress` (0 → 1 as the landing
 * scrolls away) turns the orange off and the black up, and the picture settles into `end`
 * (the page's own background), so the next section rises out of the same dark.
 */

const VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 texelSize;
void main () {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
`;

const FRAG = {
  splat: `${HEAD}
uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
void main () {
  vec2 p = vUv - point;
  p.x *= aspectRatio;
  vec3 s = exp(-dot(p, p) / radius) * color;
  outColor = vec4(texture(uTarget, vUv).xyz + s, 1.0);
}`,
  advection: `${HEAD}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform vec3 dissipation;
void main () {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
  vec4 r = texture(uSource, coord);
  outColor = vec4(r.rgb / (1.0 + dissipation * dt), 1.0);
}`,
  divergence: `${HEAD}
uniform sampler2D uVelocity;
void main () {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) { L = -C.x; }
  if (vR.x > 1.0) { R = -C.x; }
  if (vT.y > 1.0) { T = -C.y; }
  if (vB.y < 0.0) { B = -C.y; }
  outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
  curl: `${HEAD}
uniform sampler2D uVelocity;
void main () {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  outColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
  vorticity: `${HEAD}
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main () {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + force * dt;
  outColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
}`,
  pressure: `${HEAD}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main () {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float d = texture(uDivergence, vUv).x;
  outColor = vec4((L + R + B + T - d) * 0.25, 0.0, 0.0, 1.0);
}`,
  gradient: `${HEAD}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main () {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  outColor = vec4(v, 0.0, 1.0);
}`,
  clear: `${HEAD}
uniform sampler2D uTexture;
uniform float value;
void main () {
  outColor = value * texture(uTexture, vUv);
}`,
  display: `${HEAD}
uniform sampler2D uDye;
uniform vec3 uBg;
uniform vec2 uLight;
uniform float uFade;
float height (vec2 uv) {
  vec3 d = texture(uDye, uv).rgb;
  return 1.0 - exp(-(d.r + d.g) * 1.8);
}
void main () {
  vec3 d = texture(uDye, vUv).rgb;
  float o = d.r;
  float k = d.g;

  // the surface: a normal from the inks' height, lit by a light that travels
  float hL = height(vL);
  float hR = height(vR);
  float hT = height(vT);
  float hB = height(vB);
  vec3 n = normalize(vec3((hL - hR) * 4.5, (hB - hT) * 4.5, 1.0));
  vec3 l = normalize(vec3(uLight, 0.85));
  vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
  float diff = clamp(dot(n, l), 0.0, 1.0);
  float spec = pow(max(dot(n, h), 0.0), 64.0);
  float bend = 1.0 - n.z;

  // orange ink: ember where thin, glowing orange, a hot core where deep, light through it
  float oa = 1.0 - exp(-o * 3.0);
  vec3 oc = mix(vec3(0.34, 0.06, 0.0), vec3(1.0, 0.416, 0.0), smoothstep(0.0, 0.5, oa));
  oc = mix(oc, vec3(1.0, 0.7, 0.34), smoothstep(0.72, 1.0, oa) * 0.5);
  oc *= 0.72 + 0.5 * diff;
  oc += spec * vec3(1.0, 0.9, 0.78) * 1.3;
  oc += pow(oa, 3.0) * vec3(0.12, 0.04, 0.0);

  // obsidian ink: nearly black, seen by its glints and where its surface bends
  vec3 kc = vec3(0.014, 0.014, 0.017);
  kc += spec * vec3(0.66, 0.7, 0.78) * 0.75;
  kc += pow(bend, 1.2) * vec3(0.36, 0.34, 0.33);

  // each spot belongs to the ink there is more of; where they meet, an edge
  float cover = 1.0 - exp(-(o + k) * 3.2);
  float share = o / (o + k + 0.0001);
  vec3 surface = mix(kc, oc, smoothstep(0.3, 0.7, share));
  vec3 col = mix(uBg, surface, cover);

  // a little vignette, deeper along the foot and the head where the words sit, and dither
  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.5;
  col *= mix(0.42, 1.0, smoothstep(0.0, 0.34, vUv.y)) * mix(0.7, 1.0, smoothstep(1.0, 0.84, vUv.y));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  // the settle: the picture gives way to the page behind it (premultiplied alpha)
  float a = 1.0 - uFade;
  outColor = vec4(col * a, a);
}`,
};

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/**
 * Starts the liquid in `canvas`. Returns null where WebGL2 with float targets is missing (the
 * caller shows a still fallback), otherwise { start, setProgress, dispose }.
 */
export function createFluid(canvas, { reduced = false, getScrollVelocity = () => 0, getProgress = () => 0, onFrame, bg = "#090909" } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, depth: false, stencil: false, antialias: false, powerPreference: "high-performance" });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const SIM = small ? 72 : 128;
  const DYE = small ? 448 : 900;
  const SOLVE = small ? 12 : 20; // pressure iterations

  // ---------- programs ----------
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const programs = {};
  for (const [name, src] of Object.entries(FRAG)) {
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, src));
    gl.bindAttribLocation(p, 0, "aPosition");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(p, i);
      u[info.name] = gl.getUniformLocation(p, info.name);
    }
    programs[name] = { p, u };
  }

  // one big triangle pair covering the screen
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);

  // ---------- render targets ----------
  const textures = [];
  const fbos = [];
  const target = (w, h, internal, format) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    textures.push(tex);
    fbos.push(fbo);
    return { tex, fbo, w, h, tx: 1 / w, ty: 1 / h };
  };
  const pair = (w, h, internal, format) => {
    let a = target(w, h, internal, format);
    let b = target(w, h, internal, format);
    return {
      get read() {
        return a;
      },
      get write() {
        return b;
      },
      swap() {
        [a, b] = [b, a];
      },
    };
  };
  const size = (res) => {
    const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    return aspect >= 1 ? [Math.round(res * aspect), res] : [res, Math.round(res / aspect)];
  };

  let velocity;
  let dye;
  let pressure;
  let divergence;
  let curlT;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width === w && canvas.height === h && velocity) return false;
    canvas.width = w;
    canvas.height = h;
    // fresh targets at the new shape (the old ones go)
    textures.splice(0).forEach((t) => gl.deleteTexture(t));
    fbos.splice(0).forEach((f) => gl.deleteFramebuffer(f));
    const [sw, sh] = size(SIM);
    const [dw, dh] = size(DYE);
    velocity = pair(sw, sh, gl.RG16F, gl.RG);
    dye = pair(dw, dh, gl.RGBA16F, gl.RGBA);
    pressure = pair(sw, sh, gl.R16F, gl.RED);
    divergence = target(sw, sh, gl.R16F, gl.RED);
    curlT = target(sw, sh, gl.R16F, gl.RED);
    return true;
  };
  resize();
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return null;
  }

  // ---------- passes ----------
  const bind = (name) => {
    const prog = programs[name];
    gl.useProgram(prog.p);
    return prog.u;
  };
  const tex = (u, unit, t) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.uniform1i(u, unit);
  };
  const draw = (t) => {
    if (t) {
      gl.viewport(0, 0, t.w, t.h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    } else {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };
  const aspect = () => canvas.width / canvas.height;

  // a push (and/or ink) at a point; x, y in 0–1 from the bottom left
  const splat = (x, y, vx, vy, ink, radius) => {
    let u = bind("splat");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uTarget, 0, velocity.read);
    gl.uniform1f(u.aspectRatio, aspect());
    gl.uniform2f(u.point, x, y);
    gl.uniform3f(u.color, vx, vy, 0);
    gl.uniform1f(u.radius, radius);
    draw(velocity.write);
    velocity.swap();
    if (ink) {
      u = bind("splat");
      gl.uniform2f(u.texelSize, dye.read.tx, dye.read.ty);
      tex(u.uTarget, 0, dye.read);
      gl.uniform1f(u.aspectRatio, aspect());
      gl.uniform2f(u.point, x, y);
      gl.uniform3f(u.color, ink[0], ink[1], 0);
      gl.uniform1f(u.radius, radius * 1.15);
      draw(dye.write);
      dye.swap();
    }
  };

  const step = (dt, dissO, dissK) => {
    let u = bind("curl");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uVelocity, 0, velocity.read);
    draw(curlT);

    u = bind("vorticity");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uVelocity, 0, velocity.read);
    tex(u.uCurl, 1, curlT);
    gl.uniform1f(u.curl, 22);
    gl.uniform1f(u.dt, dt);
    draw(velocity.write);
    velocity.swap();

    u = bind("divergence");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uVelocity, 0, velocity.read);
    draw(divergence);

    u = bind("clear");
    gl.uniform2f(u.texelSize, pressure.read.tx, pressure.read.ty);
    tex(u.uTexture, 0, pressure.read);
    gl.uniform1f(u.value, 0.8);
    draw(pressure.write);
    pressure.swap();

    u = bind("pressure");
    gl.uniform2f(u.texelSize, pressure.read.tx, pressure.read.ty);
    tex(u.uDivergence, 1, divergence);
    for (let i = 0; i < SOLVE; i++) {
      tex(u.uPressure, 0, pressure.read);
      draw(pressure.write);
      pressure.swap();
    }

    u = bind("gradient");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uPressure, 0, pressure.read);
    tex(u.uVelocity, 1, velocity.read);
    draw(velocity.write);
    velocity.swap();

    u = bind("advection");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uVelocity, 0, velocity.read);
    tex(u.uSource, 1, velocity.read);
    gl.uniform1f(u.dt, dt);
    gl.uniform3f(u.dissipation, 0.25, 0.25, 0.25);
    draw(velocity.write);
    velocity.swap();

    u = bind("advection");
    gl.uniform2f(u.texelSize, velocity.read.tx, velocity.read.ty);
    tex(u.uVelocity, 0, velocity.read);
    tex(u.uSource, 1, dye.read);
    gl.uniform1f(u.dt, dt);
    gl.uniform3f(u.dissipation, dissO, dissK, 1);
    draw(dye.write);
    dye.swap();
  };

  const BG = hex(bg);
  const render = (t, p) => {
    const u = bind("display");
    // the surface is read two texels apart: a smoother, more liquid normal
    gl.uniform2f(u.texelSize, dye.read.tx * 2, dye.read.ty * 2);
    tex(u.uDye, 0, dye.read);
    gl.uniform3f(u.uBg, ...BG);
    const a = t * 0.13 + p * 3.2;
    gl.uniform2f(u.uLight, Math.cos(a) * 0.75, Math.sin(a * 0.8) * 0.75);
    gl.uniform1f(u.uFade, smooth(0.6, 0.96, p));
    draw(null);
  };

  // ---------- the two sources ----------
  // each wanders on incommensurate sines and pulses at random, so the flow never repeats
  const src = (side) => ({ side, burst: 0, next: 1 + Math.random() * 2, seed: Math.random() * 100 });
  const left = src(-1);
  const right = src(1);
  const emit = (s, t, dt, strength, p) => {
    s.next -= dt;
    if (s.next <= 0) {
      s.burst = 0.6 + Math.random() * 0.8;
      s.next = 1.6 + Math.random() * 3.6;
    }
    s.burst *= Math.exp(-dt * 1.6);
    const k = s.seed;
    const y = 0.5 + 0.27 * Math.sin(t * 0.21 + k) + 0.12 * Math.sin(t * 0.67 + k * 2.1) + 0.05 * Math.sin(t * 1.9 + k);
    const x = s.side < 0 ? 0.015 : 0.985;
    const speed = (240 + 520 * s.burst) * strength;
    const tilt = 0.45 * Math.sin(t * 0.37 + k * 1.7) + 0.2 * Math.sin(t * 1.13 + k);
    const ink = (0.045 + 0.09 * s.burst) * strength * (dt * 60);
    const r = (0.0035 + 0.004 * s.burst) * (1 + p * 1.5);
    // the orange a little scarcer than the black, so the dark stays the ground
    splat(x, y, -s.side * speed, speed * tilt, s.side < 0 ? [ink * 0.78, 0] : [0, ink], r);
  };

  // ---------- input ----------
  const pointer = { x: 0, y: 0, dx: 0, dy: 0, moved: false, seen: false };
  const onMove = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    if (cy < r.top || cy > r.bottom) return;
    const x = (cx - r.left) / r.width;
    const y = 1 - (cy - r.top) / r.height;
    if (pointer.seen) {
      pointer.dx += x - pointer.x;
      pointer.dy += y - pointer.y;
      pointer.moved = true;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.seen = true;
  };
  const onPointer = (e) => onMove(e.clientX, e.clientY);
  const onTouch = (e) => e.touches[0] && onMove(e.touches[0].clientX, e.touches[0].clientY);
  const onTouchEnd = () => (pointer.seen = false);

  // ---------- the loop ----------
  let raf = 0;
  let last = 0;
  let t = 0;
  let started = false;
  let visible = true;
  let paused = false; // the game is up: the site under it draws nothing
  let alive = true;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (!visible || paused || document.hidden) {
      last = now;
      return;
    }
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - (last || now)) / 1000 || 1 / 60));
    last = now;
    if (resize()) t = 0;
    const p = getProgress();
    tick(dt, p);
    render(t, p);
    onFrame?.(p);
  };

  const tick = (dt, p) => {
    t += dt;
    if (started) {
      const o = 1 - smooth(0.2, 0.62, p); // the orange stops pouring
      const k = 1 + 1.6 * smooth(0.1, 0.65, p); // the black pours harder
      if (o > 0.01) emit(left, t, dt, o, p);
      emit(right, t, dt, k, p);
      // past the middle, the black also comes in from above and below, closing the space
      if (p > 0.3) {
        const c = smooth(0.3, 0.75, p) * (dt * 60);
        const xx = 0.5 + 0.45 * Math.sin(t * 0.9);
        splat(xx, 0.99, 0, -200 * c, [0, 0.06 * c], 0.006);
        splat(1 - xx, 0.01, 0, 200 * c, [0, 0.06 * c], 0.006);
      }
    }
    // the pointer: a push where it moves, a faint trace of orange where it is fast
    if (pointer.moved) {
      const sp = Math.hypot(pointer.dx, pointer.dy);
      const trace = Math.min(0.12, sp * 1.4) * (1 - p);
      splat(pointer.x, pointer.y, pointer.dx * 6500, pointer.dy * 6500, trace > 0.004 ? [trace, 0] : null, 0.0028);
      pointer.dx = 0;
      pointer.dy = 0;
      pointer.moved = false;
    }
    // scrolling: the whole surface pushed down, as hard as the scroll is fast
    const sv = getScrollVelocity();
    if (Math.abs(sv) > 0.4) {
      const f = Math.max(-60, Math.min(60, sv));
      for (let i = 0; i < 4; i++) {
        const x = (i + 0.5) / 4 + 0.06 * Math.sin(t * 1.3 + i * 2);
        splat(x, 0.55 + 0.12 * Math.sin(t * 0.8 + i), 0, -f * 26, null, 0.012);
      }
    }
    step(dt, 0.36 + 2.4 * smooth(0.38, 0.85, p), 0.3 - 0.14 * smooth(0.1, 0.65, p));
  };

  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  const lost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    alive = false;
  };
  canvas.addEventListener("webglcontextlost", lost);

  if (reduced) {
    // motion off: let the inks meet off screen, then hold one frame of it
    started = true;
    for (let i = 0; i < 260; i++) tick(1 / 60, 0);
    render(t, 0);
    const again = () => {
      if (resize()) {
        started = true;
        for (let i = 0; i < 260; i++) tick(1 / 60, 0);
      }
      render(t, 0);
    };
    window.addEventListener("resize", again);
    return {
      start() {},
      pause() {},
      dispose() {
        window.removeEventListener("resize", again);
        io.disconnect();
        canvas.removeEventListener("webglcontextlost", lost);
        free();
      },
    };
  }

  window.addEventListener("pointermove", onPointer, { passive: true });
  canvas.parentElement.addEventListener("touchmove", onTouch, { passive: true });
  canvas.parentElement.addEventListener("touchend", onTouchEnd, { passive: true });
  raf = requestAnimationFrame(frame);

  function free() {
    if (!alive) return;
    alive = false;
    textures.forEach((x) => gl.deleteTexture(x));
    fbos.forEach((x) => gl.deleteFramebuffer(x));
    Object.values(programs).forEach(({ p }) => gl.deleteProgram(p));
    gl.deleteShader(vs);
    gl.deleteBuffer(vbo);
    gl.deleteBuffer(ibo);
    // (the context itself stays: under StrictMode the same canvas mounts again at once)
  }

  return {
    // the two inks begin to pour (when the landing is shown)
    start() {
      started = true;
    },
    // nothing to draw while something covers the site (the game)
    pause(on) {
      paused = on;
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.parentElement?.removeEventListener("touchmove", onTouch);
      canvas.parentElement?.removeEventListener("touchend", onTouchEnd);
      canvas.removeEventListener("webglcontextlost", lost);
      free();
    },
  };
}
