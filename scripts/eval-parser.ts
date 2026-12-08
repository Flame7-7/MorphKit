import { classifyLocal, rankClause } from "../src/lib/intent";
import { categories, toolDetails, toolIds } from "../src/lib/tools";

const rows = new Map(categories.map((category) => [category, { total: 0, first: 0, top3: 0 }]));
const failures: string[] = [];
let total = 0;
let first = 0;
let top3 = 0;
for (const id of toolIds) {
  const tool = toolDetails(id);
  const row = rows.get(tool.category)!;
  for (const { prompt } of tool.examples) {
    row.total++;
    total++;
    let exact = false;
    let selected = "unmatched";
    try { selected = classifyLocal(prompt).steps[0].tool; exact = selected === id; } catch { /* Count unmatched commands. */ }
    const candidates = rankClause(prompt);
    if (candidates.some((candidate) => candidate.id === id)) { row.top3++; top3++; }
    if (exact) { row.first++; first++; }
    else failures.push(JSON.stringify(prompt) + ": " + id + " expected, " + selected + " selected.");
  }
}
const percent = (success: number, count: number) => (100 * success / count).toFixed(1) + "%";
console.log("| Category | Examples | Top 1 | Top 3 |\n| --- | ---: | ---: | ---: |");
for (const [category, row] of rows) {
  if (row.total) console.log("| " + [category, row.total, percent(row.first, row.total), percent(row.top3, row.total)].join(" | ") + " |");
}
console.log("| Overall | " + [total, percent(first, total), percent(top3, total)].join(" | ") + " |");
if (failures.length) console.log("\nParser misses\n\n" + failures.map((failure) => "- " + failure).join("\n"));
if (first / total < .92) process.exitCode = 1;
