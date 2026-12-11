import { rankClause, splitPrompt, stepFromClause, type Candidate } from "./intent";
import { rankLexical } from "./retrieval";
import { accepts, toolDetails, type Kind } from "./tools";
import { parsePlan, type Step } from "./workflow";
import { extractOptions } from "./extract-options";

export function fuseRanks(clause: string, semantic: Candidate[], input?: Kind) {
  const compatible = ({ id }: Candidate) => !input || accepts(toolDetails(id).input, input);
  const dense = semantic.filter(compatible);
  const lexical = rankLexical(clause).filter((entry) => entry.score > 0 && compatible(entry));
  const rules = rankClause(clause, clause, input).filter(compatible);
  const scores = new Map<Candidate["id"], number>();
  for (const [weight, rankings] of [[1, dense], [.65, lexical]] as const) {
    rankings.slice(0, 40).forEach(({ id }, index) => scores.set(id, (scores.get(id) ?? 0) + weight / (10 + index)));
  }
  for (const { id, score } of rules) {
    if (score >= 45) scores.set(id, (scores.get(id) ?? 0) + (score >= 84 ? .24 : .028));
  }
  return [...scores].map(([id, score]) => ({ id, score, similarity: dense.find((candidate) => candidate.id === id)?.score ?? 0 }))
    .sort((a, b) => b.score - a.score);
}

export function matchSemantic(prompt: string, candidates: Candidate[][], input?: Kind) {
  const steps: Step[] = [];
  let alternatives: Candidate[] = [];
  const clauses = splitPrompt(prompt);
  for (const [index, clause] of clauses.entries()) {
    const ranks = fuseRanks(clause, candidates[index] ?? [], input);
    const [first, second] = ranks;
    alternatives = ranks.slice(0, 3);
    const confident = first && first.score >= .09 && (first.similarity >= .36 || first.score >= .20) &&
      first.score - (second?.score ?? 0) >= .012;
    const [rule, runnerUp] = rankClause(clause, prompt, input);
    const fallback = rule && rule.score >= 40 && rule.score - (runnerUp?.score ?? 0) >= 12 &&
      (!input || accepts(toolDetails(rule.id).input, input)) ? rule : undefined;
    const selected = confident ? first : fallback;
    if (!selected) return { alternatives };
    const step = stepFromClause(selected.id, clause);
    steps.push({ ...step, options: extractOptions(selected.id, clause, step.options) });
    input = toolDetails(selected.id).output;
  }
  return { alternatives, plan: parsePlan({ steps }) };
}
