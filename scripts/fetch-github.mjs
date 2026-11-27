/*
 * Snapshot of Rifat's public GitHub repositories for the site (src/data/github.json), read
 * from github.com's own pages (no token needed, no third-party service). Runs before every build (npm "prebuild"); if
 * GitHub can't be reached the last snapshot is kept and the build goes on.
 */
import { readFile, writeFile } from "node:fs/promises";

const USER = "rifff-fin";
const OUT = new URL("../src/data/github.json", import.meta.url);
const HIDE = new Set(["My-Portfolio", `${USER}.github.io`, "Abdul-Mannaf-nfc-profile"]); // the site itself, and what Rifat chose not to show
const get = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": "portfolio-build" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
};
const unescape = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

async function repos() {
  const list = [];
  for (let page = 1; page <= 4; page++) {
    const html = await get(`https://github.com/${USER}?tab=repositories&page=${page}`);
    const items = [...html.matchAll(/<li class="col-12 d-flex[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    for (const li of items) {
      const name = li.match(/itemprop="name codeRepository"[^>]*>\s*([^<]+?)\s*</)?.[1];
      if (!name || HIDE.has(name) || li.includes("Forked from") || list.some((r) => r.name === name)) continue;
      const desc = li.match(/itemprop="description">\s*([\s\S]*?)\s*<\/p>/)?.[1];
      list.push({
        name,
        desc: desc ? unescape(desc.replace(/<[^>]+>/g, "").trim()) : "",
        lang: li.match(/itemprop="programmingLanguage">([^<]+)</)?.[1] ?? null,
        updated: li.match(/<relative-time[^>]*datetime="([^"]+)"/)?.[1]?.slice(0, 10) ?? null,
      });
    }
    if (!html.includes(`page=${page + 1}`)) break;
  }
  return list;
}

try {
  const list = await repos();
  if (!list.length) throw new Error("no repositories in the page");
  const data = { user: USER, fetched: new Date().toISOString().slice(0, 10), repos: list };
  await writeFile(OUT, JSON.stringify(data) + "\n");
  console.log(`github.json: ${list.length} repositories`);
} catch (e) {
  const kept = await readFile(OUT, "utf8").catch(() => null);
  console.warn(`github.json not refreshed (${e.message}); ${kept ? "keeping the last snapshot" : "no snapshot yet"}`);
  if (!kept) {
    await writeFile(OUT, JSON.stringify({ user: USER, fetched: null, repos: [] }) + "\n");
  }
}
