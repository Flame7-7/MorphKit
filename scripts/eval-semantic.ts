import { readFileSync } from "node:fs";
import { env, pipeline } from "@huggingface/transformers";
import { z } from "zod";
import { splitPrompt, classifyLocal, rankClause, type Candidate } from "../src/lib/intent";
import { indexMetadata, scoreEmbeddings } from "../src/lib/semantic-index";
import { fuseRanks, matchSemantic } from "../src/lib/semantic-plan";
import { accepts, toolIds, toolDetails } from "../src/lib/tools";

async function main() {
  const target = process.argv[2] ?? "public/search";
  const tuning = process.argv.includes("--tuning");
  const cases = z.array(z.object({
    prompt: z.string(),
    expected: z.array(z.enum(toolIds)),
    input: z.enum(["images", "pdfs", "files", "video", "audio", "text", "textPair", "none"]).optional(),
    clauses: z.array(z.string()).optional(),
    options: z.array(z.record(z.string(), z.union([z.number(), z.string()]))).optional(),
  })).parse(JSON.parse(readFileSync("tests/fixtures/" + (tuning ? "tuning-phrasings" : "held-out-phrasings") + ".json", "utf8")));
  if (process.env.MORPHKIT_EMBEDDING_CACHE) env.cacheDir = process.env.MORPHKIT_EMBEDDING_CACHE;
  const info = indexMetadata.parse(JSON.parse(readFileSync(target + "/index.json", "utf8")));
  const index = Int8Array.from(readFileSync(target + "/index.i8"));
  const embed = await pipeline("feature-extraction", info.model, { dtype: "q8" });
  const split = cases.map(({ prompt }) => { try { return splitPrompt(prompt); } catch { return []; } });
  const unique = [...new Set(split.flat())];
  const ranks = new Map<string, Candidate[]>();
  for (let start = 0; start < unique.length; start += 24) {
    const clauses = unique.slice(start, start + 24);
    const tensor = await embed(clauses, { pooling: info.pooling, normalize: true });
    const data = tensor.data;
    if (!(data instanceof Float32Array)) throw new Error("Unexpected embedding type.");
    clauses.forEach((clause, i) => ranks.set(clause,
      scoreEmbeddings(data.subarray(i * info.dimensions, (i + 1) * info.dimensions), index, info)));
  }
  await embed.dispose();
  const categories = new Map<string, number[]>();
  const pairs = new Map<string, number>();
  const misses: { prompt: string; expected: string[]; got: string[]; loss: number }[] = [];
  const fields = new Map<string, { matched: number; total: number }>();
  for (const [i, row] of cases.entries()) {
    const clauses = split[i];
    const semantic = clauses.map((clause) => ranks.get(clause) ?? []);
    const contexts = row.expected.map((_, i) => i ? toolDetails(row.expected[i - 1]).output : row.input);
    const dense = semantic.map((ranks, i) => ranks.filter(({ id }) => !contexts[i] || accepts(toolDetails(id).input, contexts[i]!)));
    const fused = clauses.map((clause, i) => fuseRanks(clause, semantic[i], contexts[i]));
    const regex = clauses.map((clause, i) => rankClause(clause, row.prompt, contexts[i]));
    let plan;
    let regexPlan;
    try { plan = matchSemantic(row.prompt, semantic, row.input).plan; } catch { /* Invalid plan. */ }
    try { regexPlan = classifyLocal(row.prompt, row.input); } catch { /* No match. */ }
    const matches = (items: Candidate[][], k: number) => items.length === row.expected.length &&
      items.every((items, j) => items.slice(0, k).some(({ id }) => id === row.expected[j]));
    const exact = (ids?: string[]) => ids?.join() === row.expected.join();
    const got = plan?.steps.map(({ tool }) => tool) ?? [];
    let fullPlan = exact(got);
    for (const [step, options] of row.options?.entries() ?? []) {
      const name = row.expected[step];
      const tally = fields.get(name) ?? { matched: 0, total: 0 };
      for (const [field, value] of Object.entries(options)) {
        const matched = plan?.steps[step]?.tool === name && plan.steps[step].options[field] === value;
        tally.total++;
        tally.matched += Number(matched);
        fullPlan &&= matched;
      }
      fields.set(name, tally);
    }
    const segmented = row.clauses ? clauses.join("\n") === row.clauses.join("\n") : clauses.length === row.expected.length;
    const metrics = [1, +exact(regexPlan?.steps.map(({ tool }) => tool)), +matches(regex, 3), +matches(dense, 1),
      +matches(dense, 3), +matches(fused, 1), +matches(fused, 3), +exact(got), +fullPlan, +segmented];
    for (const category of [toolDetails(row.expected[0]).category, "Overall"]) {
      const tally = categories.get(category) ?? metrics.map(() => 0);
      metrics.forEach((value, i) => { tally[i] += value; });
      categories.set(category, tally);
    }
    if (!exact(got)) {
      const key = row.expected[0] + " → " + (got[0] ?? fused[0]?.[0]?.id ?? "no match");
      pairs.set(key, 1 + (pairs.get(key) ?? 0));
      misses.push({ prompt: row.prompt, expected: row.expected, got, loss: Number(!matches(fused, 3)) + Number(!segmented) });
    }
  }
  console.log(info.model + " · " + (tuning ? "tuning" : "held-out") + " · " + index.length + " index bytes");
  console.log("| Category | Cases | Regex 1 | Regex 3 | Semantic 1 | Semantic 3 | Fusion 1¹ | Fusion 3¹ | Accepted plan | Plan + labeled fields | Segmentation² |");
  console.log("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const [name, [total, ...tallies]] of categories) {
    console.log("| " + [name, total, ...tallies.map((value) => (value / total * 100).toFixed(1) + "%")].join(" | ") + " |");
  }
  console.log("¹ Per-clause ranks use labeled prior output. ² Clause count unless exact boundaries are labeled.");
  console.log("Labeled fields by tool", JSON.stringify(Object.fromEntries(fields)));
  if (!process.argv.includes("--summary")) {
    console.log("Confusions", JSON.stringify([...pairs].sort((a, b) => b[1] - a[1]).slice(0, 30)));
    console.log("Worst misses", JSON.stringify(misses.sort((a, b) => b.loss - a.loss).slice(0, 30), null, 2));
  }
}

void main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
