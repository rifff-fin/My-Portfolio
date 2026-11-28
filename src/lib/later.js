/**
 * Runs `fn` once the visitor starts moving (a scroll, a touch, a key) or after `ms`, whichever
 * comes first, in an idle moment. The heavy extras (the 3D dust, Riff in the corner) wait for
 * it, so on a phone the first screen comes up before they start downloading.
 * Returns a cancel function.
 */
export function afterSettle(fn, ms = 3500) {
  const events = ["scroll", "wheel", "touchstart", "keydown", "pointerdown"];
  let done = false;
  let timer = 0;
  const off = () => {
    clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, go));
  };
  function go() {
    if (done) return;
    done = true;
    off();
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60));
    idle(() => fn(), { timeout: 1500 });
  }
  events.forEach((e) => window.addEventListener(e, go, { passive: true }));
  timer = setTimeout(go, ms);
  return () => {
    done = true;
    off();
  };
}
