/**
 * The six gems of the Gauntlet, and the world each one waits in. Five can be taken; the Soul
 * gem has to be traded for (it opens once the other five are set).
 */
export const GEMS = [
  { id: "power", name: "Power", color: "#a066ff", place: "The Drowned Temple", task: "Carry the fire to all three braziers, then to the orb." },
  { id: "space", name: "Space", color: "#3d8bff", place: "The Frozen Moon", task: "Wake all three frost pylons before the cold does." },
  { id: "reality", name: "Reality", color: "#ff3a4c", place: "The Crimson Wastes", task: "Three gems, two of them lies. A lie casts no shadow." },
  { id: "mind", name: "Mind", color: "#ffd23b", place: "The Golden City", task: "Watch the plates light up, then walk them in the same order." },
  { id: "time", name: "Time", color: "#2bdc78", place: "The Clockwork Grove", task: "Turn the hourglasses to slow time, then catch the gem." },
  { id: "soul", name: "Soul", color: "#ff8a1a", place: "The Peak of Mist", task: "It is not taken. It is traded." },
];

export const GEM = Object.fromEntries(GEMS.map((g) => [g.id, g]));

/** The settings on the glove, in order: four knuckles, the thumb, the back of the hand. */
export const SETTINGS = ["power", "space", "reality", "soul", "time", "mind"];
