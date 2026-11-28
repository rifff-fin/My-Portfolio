import { getPrefs } from "./audio";
import { GEM, GEMS } from "./gems";

/*
 * The talks in the gem quest, and their voices. A talk is a set of lines: each has who speaks,
 * the text, and either the next line, or choices (each going to a line, or ending the talk with
 * a result the world acts on). The voices are the browser's own speech, pitched per speaker;
 * they speak only while sound effects are on.
 */

export const SPEAKERS = {
  riff: { name: "Riff", color: "#ff7a1b" },
  keeper: { name: "The Keeper", color: "#e7b54a" },
  ferryman: { name: "The Ferryman", color: "#ff9a3a" },
};

const KEEPER_FIRST = {
  start: "a",
  lines: {
    a: { who: "keeper", text: "So the bridge brought you here. Few find this place, little machine.", next: "b" },
    b: { who: "riff", text: "I’m Riff. I show people round Rifat’s work. Where am I?", next: "c" },
    c: { who: "keeper", text: "Between worlds. The glove on that pedestal is the Gauntlet. It was made to hold six gems.", next: "d" },
    d: { who: "keeper", text: "Long ago the gems were scattered, one to a world. Bring them home, and the glove will grant you a snap.", next: "e" },
    e: {
      who: "riff",
      text: "…",
      choices: [
        { label: "Where do I start?", to: "f" },
        { label: "What does the snap do?", to: "g" },
      ],
    },
    f: { who: "keeper", text: "Wear the Gauntlet, then step onto the Bifrost. It will take you to any world where a gem is waiting.", next: "h" },
    g: {
      who: "keeper",
      text: "Everything around you turns to dust. Snap again and it all comes back. The only power worth having is the kind you can undo.",
      next: "f",
    },
    h: { who: "keeper", text: "Five of the gems can be taken. The sixth must be paid for. Go.", end: "keeper-done" },
  },
};

/** what the Keeper says later, by how far the quest has come, and what you can ask him */
function keeperLater({ worn, gems }) {
  const n = gems.length;
  const next = GEMS.find((g) => g.id !== "soul" && !gems.includes(g.id));
  let now;
  let where;
  if (n === 6) {
    now = "All six. The snap is yours now. Use it gently.";
    where = "Nowhere. You have what you came for. Snap, and see what it costs to undo.";
  } else if (n === 5) {
    now = "Five. The last gem waits on the Peak of Mist.";
    where = "The Peak of Mist. The Ferryman keeps the Soul gem there. It cannot be taken, only traded.";
  } else if (!worn && n === 0) {
    now = "The glove first. It waits on the pedestal.";
    where = "Put on the Gauntlet, then step onto the Bifrost.";
  } else {
    now = n === 0 ? "No gems yet. The glove is light." : `${n} of six. The glove grows heavier.`;
    where = next ? `${next.place} still keeps the ${next.name} gem. ${next.task}` : "The Peak of Mist.";
  }
  return {
    start: "a",
    lines: {
      a: { who: "keeper", text: now, next: "b" },
      b: {
        who: "riff",
        text: "…",
        choices: [
          { label: "Where next?", to: "c" },
          { label: "What do the worlds test?", to: "d" },
          { label: "Goodbye", to: "z" },
        ],
      },
      c: { who: "keeper", text: where, next: "b" },
      d: {
        who: "keeper",
        text: "Each gem asks for something. Power, fire carried quickly. Space, speed on ice. Reality, a careful eye. Mind, a memory. Time, a plan. Soul, a price.",
        next: "b",
      },
      z: { who: "keeper", text: "Go well, little machine." },
    },
  };
}

const FERRYMAN = {
  start: "a",
  lines: {
    a: { who: "ferryman", text: "Welcome, Riff. Guide of Rifat’s work.", next: "b" },
    b: { who: "riff", text: "You know my name?", next: "c" },
    c: { who: "ferryman", text: "I know the name of everyone who climbs this peak, and what they came for.", next: "d" },
    d: { who: "ferryman", text: "The Soul gem is not found, and it is not taken. It is traded, for something you can never get back.", next: "e" },
    e: { who: "riff", text: "What does it want?", next: "f" },
    f: {
      who: "ferryman",
      text: "An old king of the rainbow bridge once gave an eye at a well like this one, so that he could see further. The gem asks the same of you.",
      next: "g",
    },
    g: {
      who: "riff",
      text: "…",
      choices: [
        { label: "Give an eye", to: "h" },
        { label: "Why an eye?", to: "j" },
        { label: "Take my memories instead", to: "k" },
        { label: "Not yet", to: "i" },
      ],
    },
    h: { who: "ferryman", text: "Half your sight, for the whole of everything. So be it.", end: "sacrifice" },
    i: { who: "ferryman", text: "The peak will wait. It always does.", end: null },
    j: {
      who: "ferryman",
      text: "Because an eye is how you see what you build. Give one, and you learn to look harder with the other.",
      next: "g",
    },
    k: {
      who: "ferryman",
      text: "Without your memories you would not be Riff. The gem wants a price, not an ending. Choose again.",
      next: "g",
    },
  },
};

const FERRYMAN_DONE = { start: "a", lines: { a: { who: "ferryman", text: "It is done. Go now, and see further." } } };

/** the talk to play, given who is spoken to and the state of the quest */
export function talkFor(id, q) {
  if (id === "keeper") return q.metKeeper ? keeperLater(q) : KEEPER_FIRST;
  if (id === "ferryman") return q.gems.includes("soul") ? FERRYMAN_DONE : FERRYMAN;
  return null;
}

/** the line Riff says when the fifth gem is set */
export const MIGHTY = "I am invincible.";

export const gemLine = (id, n) => `The ${GEM[id].name} gem — ${n} of 6`;

/* ---------- the voices ---------- */
const VOICE = {
  riff: { pitch: 1.3, rate: 1.04 },
  keeper: { pitch: 0.6, rate: 0.86 },
  ferryman: { pitch: 0.35, rate: 0.8 },
  mighty: { pitch: 0.5, rate: 0.74 },
};
let voice;
const pick = () => {
  if (voice !== undefined) return voice;
  const all = window.speechSynthesis?.getVoices?.() ?? [];
  if (!all.length) return null; // not loaded yet: try again next time
  const en = all.filter((v) => /^en/i.test(v.lang));
  voice = en.find((v) => /male|daniel|david|guy|ryan|george|arthur/i.test(v.name)) ?? en[0] ?? all[0] ?? null;
  return voice;
};

export function speak(text, who = "riff") {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  const prefs = getPrefs();
  if (!synth || prefs.muted || !prefs.sfx || !text || text === "…") return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[’‘]/g, "'"));
  const v = pick();
  if (v) u.voice = v;
  Object.assign(u, VOICE[who] ?? VOICE.riff);
  synth.speak(u);
}

export function hush() {
  window.speechSynthesis?.cancel();
}
