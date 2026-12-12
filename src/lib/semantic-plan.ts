import { rankClause, splitPrompt, stepFromClause, type Candidate } from "./intent";
import { accepts, toolDetails, type Kind } from "./tools";
import { parsePlan, type Step } from "./workflow";
import { extractOptions } from "./extract-options";

export function fuseRanks(clause: string, semantic: Candidate[], input?: Kind) {
  const compatible = ({ id }: Candidate) => !input || accepts(toolDetails(id).input, input);
  const dense = semantic.filter(compatible);
  const rules = rankClause(clause, clause, input).filter(compatible);
  const scores = new Map<Candidate["id"], number>();
  dense.slice(0, 40).forEach(({ id }, index) => scores.set(id, 1 / (10 + index)));
  for (const { id, score } of rules) {
    if (score >= 36 && score < 84 && scores.has(id)) scores.set(id,scores.get(id)! + Math.min(.018,score/3400));
    if (score >= 84) scores.set(id, (scores.get(id) ?? 0) + .24);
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
      (first.score >= .24 || first.similarity - (second?.similarity ?? 0) >= .065);
    const [rule, runnerUp] = rankClause(clause, prompt, input);
    const fallback = rule && rule.score >= 40 && rule.score - (runnerUp?.score ?? 0) >= 12 &&
      (!input || accepts(toolDetails(rule.id).input, input)) ? rule : undefined;
    const agreement=first && first.id===rule?.id && rule.score>=25 && first.similarity>=.36;
    const selected = confident || agreement ? first : fallback;
    if (!selected) return { alternatives, unresolvedStep: index };
    const step = stepFromClause(selected.id, clause);
    steps.push({ ...step, options: extractOptions(selected.id, clause, step.options) });
    input = toolDetails(selected.id).output;
  }
  return { alternatives, plan: parsePlan({ steps }), unresolvedStep: undefined };
}
