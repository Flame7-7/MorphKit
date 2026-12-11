import { mkdir, readFile, writeFile } from "node:fs/promises";
import { toolIds, toolDetails } from "../src/lib/tools.ts";

const output = process.env.MORPHKIT_PARAPHRASE_DIR ?? "data/paraphrases";
const normalize = (text) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const bare = (text) => text.replace(/[.!?]+$/, "").replace(/^./, (char) => char.toLowerCase());
const leadIns = [
  (s) => "can you " + s + " for me?",
  (s) => "how do I " + s + "?",
  (s) => "I just need to " + s,
  (s) => "could someone help me " + s,
  (s) => "help me " + s + " before I share it",
  (s) => "is there a way to " + s + " locally?",
  (s) => "quick one, " + s,
  (s) => "isko " + s + " karo",
  (s) => "mujhe " + s + " karna hai",
  (s) => "pls " + s + " rn",
  (s) => s + " plz",
  (s) => "need a way to " + s + " for work",
  (s) => "can this " + s + " here?",
  (s) => "just wna " + s + " real quick",
  (s) => "it would help if I could " + s,
  (s) => "can I use this to " + s + " without an upload?",
  (s) => "for my project I need to " + s,
  (s) => "try and " + s + " here pls",
];

async function* embeddings(embed, passages, pooling) {
  for (let offset = 0; offset < passages.length; offset += 48) {
    const batch = await embed(passages.slice(offset, offset + 48), { pooling, normalize: true });
    const dimensions = batch.dims[1];
    for (let i = 0; i < batch.dims[0]; i++) yield batch.data.subarray(i * dimensions, (i + 1) * dimensions);
  }
}

export async function paraphraseCorpus(embed, pooling, generate) {
  const frozen = JSON.parse(await readFile("tests/fixtures/held-out-phrasings.json", "utf8"));
  const exact = new Set(frozen.map(({ prompt }) => normalize(prompt)));
  const frozenVectors = [];
  for await (const vector of embeddings(embed, frozen.map(({ prompt }) => prompt), pooling)) frozenVectors.push(vector);
  function leaks(text, vector) {
    return exact.has(normalize(text)) || frozenVectors.some((frozenVector) => {
      let cosine = 0;
      for (let i = 0; i < vector.length; i++) cosine += vector[i] * frozenVector[i];
      return cosine > .88;
    });
  }
  if (generate) await mkdir(output, { recursive: true });
  const corpus = [];
  for (const id of toolIds) {
    const file = output + "/" + id + ".json";
    const tool = toolDetails(id);
    const bases = [...new Set([tool.title, ...tool.aliases, tool.description].map(bare))];
    const raw = generate ? bases.flatMap((_, pass) =>
      leadIns.map((phrase, style) => phrase(bases[(pass + style) % bases.length]))) : JSON.parse(await readFile(file, "utf8"));
    if (!Array.isArray(raw) || raw.some((text) => typeof text !== "string" || !text.trim())) throw new Error("Invalid paraphrases: " + id);
    const unique = [...new Map(raw.map((text) => [normalize(text), text])).values()];
    if (!generate && unique.length !== raw.length) throw new Error("Duplicate paraphrase: " + id);
    const accepted = [];
    let i = 0;
    for await (const vector of embeddings(embed, unique, pooling)) {
      const text = unique[i++];
      if (leaks(text, vector)) {
        if (!generate) throw new Error("Frozen fixture leakage: " + id);
      } else accepted.push(text);
      if (generate && accepted.length === 15) break;
    }
    if (accepted.length < 15 || accepted.length > 25) throw new Error("Expected 15–25 safe paraphrases: " + id);
    if (generate) await writeFile(file, JSON.stringify(accepted, null, 2) + "\n");
    corpus.push(...accepted.map((text) => ({ id, text })));
  }
  return corpus;
}
