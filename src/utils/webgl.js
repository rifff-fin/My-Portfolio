let cached = null;

/**
 * True when the browser can create a WebGL context (checked without loading three.js). The
 * check runs once: its test context is released at once, and the answer is remembered, so
 * calling this on every render costs nothing (browsers cap live contexts at about 16).
 */
export function canWebGL() {
  if (cached !== null) return cached;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    cached = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
