/**
 * The little bit of state the page shares with the dust engine. The engine (space/dust.js)
 * loads later, with three.js, so components write here instead of importing it.
 *   lit:    how far up the Fin logo is lit, as arc length 0..1 (2 = the whole logo, resting)
 *   paused: true while the gate or Riff's world covers the site (nothing to draw for)
 *   globe:  the skills globe's turn (radians), so the dust globe turns with its skill points
 */
export const dustBus = { lit: 2, paused: false, globe: { yaw: 0, pitch: 0.35 } };
