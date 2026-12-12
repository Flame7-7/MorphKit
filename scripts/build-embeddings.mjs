import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import { toolIds, toolDetails } from "../src/lib/tools.ts";
import { paraphraseCorpus } from "./paraphrases.mjs";

const output = process.argv[2] ?? "public/search";
const model = process.argv[3] ?? "Xenova/all-MiniLM-L6-v2";
const pooling = model.includes("bge-") ? "cls" : "mean";
if (process.env.MORPHKIT_EMBEDDING_CACHE) env.cacheDir = process.env.MORPHKIT_EMBEDDING_CACHE;
const bundled = resolve("public/search/models");
if (existsSync(join(bundled, model, "onnx/model_quantized.onnx"))) {
  env.localModelPath = bundled;
  env.allowRemoteModels = false;
}
const embed = await pipeline("feature-extraction", model, { dtype: "q8" });
const corpus = toolIds.flatMap((id) => {
  const { title, aliases, description, examples } = toolDetails(id);
  return [...new Set([title, ...aliases, ...examples.map(({ prompt }) => prompt), title + ". " + description])]
    .map((text) => ({ id, text }));
});
if (process.argv.includes("--paraphrases") || process.argv.includes("--generate-paraphrases")) {
  corpus.push(...await paraphraseCorpus(embed, pooling, process.argv.includes("--generate-paraphrases")));
}
const batches = [];
let dimensions = 0;
for (let i = 0; i < corpus.length; i += 24) {
  const batch = await embed(corpus.slice(i, i + 24).map(({ text }) => text), { pooling, normalize: true });
  dimensions = batch.dims[1];
  batches.push(Buffer.from(Int8Array.from(batch.data, (value) => Math.round(value * 127)).buffer));
}
await mkdir(output, { recursive: true });
await writeFile(join(output, "index.i8"), Buffer.concat(batches));
await writeFile(join(output, "index.json"), JSON.stringify({
  model, pooling, dimensions, tools: corpus.map(({ id }) => id),
}) + "\n");
await embed.dispose();
console.log(model, corpus.length, dimensions, output);
