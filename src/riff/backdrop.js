/*
 * Where the central hilltop is in each welcome-screen background (src/assets/gate), in its own
 * pixels. The pictures cover the screen anchored at the bottom centre, so from these the
 * hilltop's place on any screen can be worked out, and Riff's rock put right on it. Kept apart
 * from riff/gateScene.js so the gate can read it without loading three.js up front.
 */
export const BACKDROPS = {
  wide: { w: 1672, h: 941, ridge: 762 },
  tall: { w: 941, h: 1672, ridge: 1447 },
};
export const TALL_QUERY = "(max-aspect-ratio: 4/5)";
