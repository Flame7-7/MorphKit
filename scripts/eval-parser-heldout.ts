import { readFileSync } from "node:fs";
import { z } from "zod";
import { classifyLocal, rankClause, splitPrompt } from "../src/lib/intent";
import { planWithModel } from "../src/lib/local-planner";
import { retrieveTools } from "../src/lib/retrieval";
import { categories, toolDetails, toolIds } from "../src/lib/tools";

const tuning = process.argv.includes("--tuning");
const stub = process.argv.includes("--stub");
const summary = process.argv.includes("--summary");
const fixture = tuning ? "tuning-phrasings" : "held-out-phrasings";
const cases = z.array(z.object({
  prompt: z.string().min(1),
  input: z.enum(["images", "pdfs", "files", "video", "audio", "text", "textPair", "none"]).optional(),
  expected: z.array(z.enum(toolIds)).min(1),
})).parse(JSON.parse(readFileSync("tests/fixtures/" + fixture + ".json", "utf8")));
const blank = () => ({ total: 0, top1: 0, top3: 0, stub: 0, retrievalStub: 0 });
const rows = new Map(categories.map((category) => [category, blank()]));
const totals = blank();
const misses: string[] = [];

async function evaluate() {
  for (const { prompt, input, expected } of cases) {
    const row = rows.get(toolDetails(expected[0]).category)!;
    let selected: string[] = [];
    let top3 = false;
    let suppliedPlanAccepted = false;
    let retrievalStubCorrect = false;
    try {
      selected = classifyLocal(prompt, input).steps.map(({ tool }) => tool);
    } catch { /* An unmatched or invalid chain is an end-to-end top-1 miss. */ }
    try {
      const clauses = splitPrompt(prompt);
      top3 = clauses.length === expected.length && clauses.every((clause, index) =>
        rankClause(clause, prompt, index ? toolDetails(expected[index - 1]).output : input)
          .some(({ id }) => id === expected[index]));
    } catch { /* An invalid split also misses top 3. */ }
    const top1 = selected.length === expected.length && selected.every((id, i) => id === expected[i]);
    if (stub) {
      try {
        const plan = await planWithModel(prompt, async () => JSON.stringify({
          steps: splitPrompt(prompt).map((clause) => ({ tool: retrieveTools(clause)[0], options: {} })),
        }));
        retrievalStubCorrect = plan.steps.length === expected.length &&
          plan.steps.every(({ tool }, i) => tool === expected[i]);
      } catch { /* The retrieval-only stub may propose an invalid workflow. */ }
      try {
        const plan = await planWithModel(prompt, async () =>
          JSON.stringify({ steps: expected.map((tool) => ({ tool, options: {} })) }));
        suppliedPlanAccepted = plan.steps.every(({ tool }, i) => tool === expected[i]);
      } catch { /* Candidate filtering or validation rejected the stub plan. */ }
    }
    for (const entry of [row, totals]) {
      entry.total++;
      entry.top1 += Number(top1);
      entry.top3 += Number(top3);
      entry.stub += Number(suppliedPlanAccepted);
      entry.retrievalStub += Number(retrievalStubCorrect);
    }
    if (!top1 || !top3) misses.push(JSON.stringify(prompt) + " [" + (input ?? "no context") +
      "] expected " + expected.join(" → ") + ", got " + (selected.join(" → ") || "no match") +
      (top3 ? " (in top 3)" : " (outside top 3)"));
  }
  const percent = (n: number, d: number) => (100 * n / d).toFixed(1) + "%";
  console.log("| Category | Cases | Top 1 | Top 3 |" + (stub ? " Retrieval-stub top 1 | Gold-stub acceptance |" : ""));
  console.log("| --- | ---: | ---: | ---: |" + (stub ? " ---: | ---: |" : ""));
  for (const [name, entry] of [...rows, ["Overall", totals] as const]) {
    if (!entry.total) continue;
    console.log("| " + [name, entry.total, percent(entry.top1, entry.total), percent(entry.top3, entry.total),
      ...(stub ? [percent(entry.retrievalStub, entry.total), percent(entry.stub, entry.total)] : [])].join(" | ") + " |");
  }
  if (stub) console.log("\nThe retrieval stub picks the first retrieval candidate per clause without using the labels. The gold stub supplies expected IDs to measure shortlist and validation acceptance. Neither runs the real model.");
  if (!summary && misses.length) console.log("\nMisses\n" + misses.map((line) => "- " + line).join("\n"));
  if (tuning && totals.top1 !== totals.total) process.exitCode = 1;
}

void evaluate().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
