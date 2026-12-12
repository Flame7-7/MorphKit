import { readdir, readFile, writeFile, stat } from "node:fs/promises";

const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const root = ".next/static";
const files = await readdir(root, { recursive: true, withFileTypes: true });
const candidates = files
  .filter((entry) => entry.isFile() && /\.(js|css|woff2?|ttf)$/.test(entry.name))
  .map((entry) => (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").replace(/^\.next\//, "/_next/"))
  .sort();
const publicAssets = ["/manifest.webmanifest", "/morphkit-192.png", "/morphkit-512.png", "/offline-packs.json", "/icon.svg", "/search/index.json", "/search/index.i8", "/demo/background-preview.mp4"];
for (const url of candidates) {
  if (/\/(?:heavy-|morphkit-local-planner\.)/.test(url)) continue;
  if (url.endsWith(".js")) {
    const source = await readFile(url.replace(/^\/_next\//, ".next/"), "utf8");
    if (/Qwen2\.5-1\.5B-Instruct-q4f16_1-MLC|ort-wasm-simd-threaded|modnet\.onnx/.test(source)) continue;
  }
  publicAssets.push(url);
}
const packs = {};
for (const [name, dirs, scripts] of [
  ["Search and background removal", ["search/models", "models/modnet", "runtime/ort"], /heavy-(?:transformers|vision)/],
  ["Face detection", ["models/blazeface","runtime/vision"], /heavy-face/],
  ["English OCR", ["models/ocr","runtime/ocr"], /heavy-ocr/],
  ["Video and audio", ["runtime/ffmpeg"], /heavy-media/],
  ["PDF renderer", ["runtime/pdf"], /^$/],
]) {
  const files = candidates.filter(url => !publicAssets.includes(url) && scripts.test(url));
  if (name.startsWith("Search")) {
    for (const url of candidates.filter(url => !publicAssets.includes(url) && !files.includes(url) && url.endsWith(".js"))) {
      if (/ort-wasm-simd-threaded|modnet\.onnx/.test(await readFile(url.replace(/^\/_next\//, ".next/"), "utf8"))) files.push(url);
    }
  }
  for (const dir of dirs) {
    for (const item of await readdir("public/"+dir,{recursive:true,withFileTypes:true})) {
      if (item.isFile() && item.name !== "LICENSE") files.push("/"+(item.parentPath+"/"+item.name).replaceAll("\\","/").slice(7));
    }
  }
  const sizes = await Promise.all(files.map(path=>stat(path.startsWith("/_next/")?path.replace("/_next/",".next/"):"public"+path)));
  packs[name] = {files, bytes:sizes.reduce((n,s)=>n+s.size,0)};
}
await writeFile("public/offline-packs.json",JSON.stringify({build,packs}));
await writeFile("public/offline-assets.js", "self.MORPHKIT_OFFLINE = " + JSON.stringify({ build, publicAssets }) + ";\n");
