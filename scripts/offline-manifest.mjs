import { readdir, readFile, writeFile } from "node:fs/promises";

const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const root = ".next/static";
const files = await readdir(root, { recursive: true, withFileTypes: true });
const candidates = files
  .filter((entry) => entry.isFile() && /\.(js|css|woff2?|ttf)$/.test(entry.name))
  .map((entry) => (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").replace(/^\.next\//, "/_next/"))
  .sort();
const publicAssets = ["/icon.svg", "/search/index.json", "/search/index.i8", "/demo/background-preview.mp4"];
for (const url of candidates) {
  if (/\/(?:heavy-|morphkit-local-planner\.)/.test(url)) continue;
  if (url.endsWith(".js")) {
    const source = await readFile(url.replace(/^\/_next\//, ".next/"), "utf8");
    if (/Qwen2\.5-1\.5B-Instruct-q4f16_1-MLC|ort-wasm-simd-threaded|modnet\.onnx/.test(source)) continue;
  }
  publicAssets.push(url);
}
await writeFile("public/offline-assets.js", "self.MORPHKIT_OFFLINE = " + JSON.stringify({ build, publicAssets }) + ";\n");
