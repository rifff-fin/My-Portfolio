import { CanvasTexture, Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";

/* Shared pieces for Riff's world: colours, canvas text, the materials. */

export const ORANGE = new Color("#ff7a1b");
export const CREAM = "#f4e6d2";

export function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function wrap(g, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      line = word;
      y += lineH;
    } else line = test;
  }
  if (line) g.fillText(line, x, y);
  return y + lineH;
}

/** A board face: number, title, body, facts — in the site's type. */
export function boardTexture({ n, title, text, facts = [] }, w = 1024, h = 640) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = "#1d1b19";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(244,223,200,0.18)";
    g.lineWidth = 3;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#ff7a1b";
    g.font = "500 30px 'JetBrains Mono', monospace";
    g.fillText(`${n} —`, 64, 92);
    g.fillStyle = CREAM;
    g.font = "500 92px Archivo, sans-serif";
    g.fillText(title, 64, 196);
    g.fillStyle = "rgba(244,230,210,0.78)";
    g.font = "400 36px Inter, sans-serif";
    let y = wrap(g, text, 64, 270, w - 128, 50);
    g.font = "500 28px 'JetBrains Mono', monospace";
    g.fillStyle = "#ffb27a";
    facts.forEach((f) => {
      y = wrap(g, `■ ${f}`, 64, y + 8, w - 128, 40);
    });
  });
}

export function labelTexture(top, bottom, w = 768, h = 256) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = "#1d1b19";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ff7a1b";
    g.font = "500 34px 'JetBrains Mono', monospace";
    g.fillText(top, 36, 70);
    g.fillStyle = CREAM;
    g.font = "500 46px Archivo, sans-serif";
    wrap(g, bottom, 36, 140, w - 72, 54);
  });
}

/** A soft round glow, for light pools and halos (white; tint it with the material colour). */
export function glowTexture() {
  return canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.35, "rgba(255,255,255,0.35)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
}

export const textPlane = (tex, w, h) =>
  new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex, toneMapped: false }));

/** The world's materials, made per world (they are disposed with it). */
export function makeMaterials() {
  return {
    dark: new MeshStandardMaterial({ color: "#262321", roughness: 0.85 }),
    stone: new MeshStandardMaterial({ color: "#2b2a30", roughness: 0.75, metalness: 0.1 }),
    pole: new MeshStandardMaterial({ color: "#3a3633", roughness: 0.6, metalness: 0.3 }),
    orange: new MeshStandardMaterial({ color: ORANGE, roughness: 0.35, metalness: 0.15, emissive: ORANGE, emissiveIntensity: 0.12 }),
    gold: new MeshStandardMaterial({ color: "#d8a64a", roughness: 0.28, metalness: 0.85 }),
    brass: new MeshStandardMaterial({ color: "#b98a3e", roughness: 0.35, metalness: 0.9 }),
    crate: new MeshStandardMaterial({ color: "#2b2724", roughness: 0.7 }),
    bulb: new MeshBasicMaterial({ color: "#fff6e8" }),
  };
}
