import { cp, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

const runtime = "public/runtime";
async function copy(source, target) {
  const destination = join(runtime, target);
  await mkdir(join(destination, ".."), { recursive: true });
  await cp(join("node_modules", source), destination, { recursive: true });
}

const ffmpeg = await readdir("node_modules/@ffmpeg/ffmpeg/dist/esm");
const ort = await readdir("node_modules/onnxruntime-web/dist");
await Promise.all([
  ...ffmpeg.filter((name) => name.endsWith(".js")).map((name) => copy("@ffmpeg/ffmpeg/dist/esm/" + name, "ffmpeg/" + name)),
  ...["ffmpeg-core.js", "ffmpeg-core.wasm"].map((name) => copy("@ffmpeg/core/dist/esm/" + name, "ffmpeg/" + name)),
  ...ort.filter((name) => /^ort-wasm.+\.(mjs|wasm)$/.test(name)).map((name) => copy("onnxruntime-web/dist/" + name, "ort/" + name)),
  copy("@mediapipe/tasks-vision/wasm", "vision"),
  copy("pdfjs-dist/legacy/build/pdf.min.mjs", "pdf/pdf.min.mjs"),
  copy("pdfjs-dist/legacy/build/pdf.worker.min.mjs", "pdf/pdf.worker.min.mjs"),
  ...["wasm", "cmaps", "standard_fonts", "iccs"].map((name) => copy("pdfjs-dist/" + name, "pdf/" + name)),
  copy("tesseract.js/dist/worker.min.js", "ocr/worker.min.js"),
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"].map((name) => copy("tesseract.js-core/" + name, "ocr/" + name)),
]);
