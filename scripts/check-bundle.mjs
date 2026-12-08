import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const limit = 150_000;
const app = ".next/server/app/";
const assets = new Map();
const routes = (await readdir(app, { recursive: true }))
  .filter((file) => file === "index.html" || /^t[/\\][^/\\]+\.html$/.test(file));
if (!routes.length) throw new Error("Build MorphKit before checking the bundle.");
const rows = [];
for (const file of routes) {
  const html = await readFile(app + file, "utf8");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  const paths = new Set();
  let inline = "";
  for (const [, attributes, contents] of scripts) {
    if (/\bnoModule\b/i.test(attributes)) continue;
    const path = /\bsrc="(\/_next\/static\/[^"]+\.js)"/.exec(attributes)?.[1];
    if (path) paths.add(path);
    else inline += contents;
  }
  for (const path of paths) {
    if (!assets.has(path)) assets.set(path, gzipSync(await readFile(decodeURIComponent(path.replace("/_next/", ".next/")))).length);
  }
  const bytes = [...paths].reduce((sum, path) => sum + assets.get(path), 0) + gzipSync(inline).length;
  rows.push({ route: file === "index.html" ? "/" : "/" + file.replaceAll("\\", "/").slice(0, -5), bytes });
}
rows.sort((a, b) => b.bytes - a.bytes);
console.log("Initial gzip JS (modern browsers, includes inline scripts)");
console.log("Home: " + rows.find(({ route }) => route === "/")?.bytes + " bytes");
console.log("Largest: " + rows[0].route + " at " + rows[0].bytes + " bytes across " + rows.length + " routes");
console.log("Budget: < " + limit + " bytes");
if (rows[0].bytes >= limit) process.exitCode = 1;
