import { stepFromClause } from "./intent";
import { retrieveTools } from "./retrieval";
import { toolDetails, type ToolId } from "./tools";
import { MAX_PROMPT, MAX_STEPS, parsePlan, type Plan } from "./workflow";

type Message = { role: "system" | "user" | "assistant"; content: string };
export type Complete = (messages: Message[], schema: string) => Promise<string>;
export type PlannerProgress = { progress: number; text: string };
export type PlannerPreparation = "download" | "cached";
export type PlannerRequest = { id: number } & ({ prompt: string } | { instruction: string; input: string } |
  { prepare: PlannerPreparation });
export type PlannerReply =
  | { id: number; type: "progress"; report: PlannerProgress }
  | { id: number; type: "result"; plan: unknown }
  | { id: number; type: "generated"; text: string }
  | { id: number; type: "ready" }
  | { id: number; type: "error"; message: string; unavailable: boolean };

function instructions(ids: ToolId[]) {
  return [
    "Turn the command into one to " + MAX_STEPS + " MorphKit steps. Return only JSON {steps:[{tool,options}]} with listed IDs. Use requested order. Omit unspecified options and never copy payloads or file names. Use an empty array for unsupported requests.",
    ...ids.flatMap((id) => {
      const tool = toolDetails(id);
      const options = Object.entries(tool.fields).map(([name, field]) => name + "=" +
        (field.type === "number" ? field.min + ".." + field.max : field.type === "select" ? field.values.join("|") : "text≤" + field.max));
      const examples = tool.examples.slice(0, 2).map(({ prompt, options }) => {
        let parsed = options ?? {};
        try { parsed = options ?? stepFromClause(id, prompt).options; } catch { /* Leave unspecified fields to the user. */ }
        return JSON.stringify(prompt) + " -> " + JSON.stringify({ steps: [{ tool: id, options: parsed }] });
      });
      return [id + " [" + tool.input + "→" + tool.output + "] " + tool.title + " " + options.join(", "), ...examples];
    }),
  ].join("\n");
}

export async function planWithModel(prompt: string, complete: Complete): Promise<Plan> {
  if (!prompt.trim() || prompt.length > MAX_PROMPT) throw new Error("Enter a command of up to " + MAX_PROMPT + " characters.");
  const ids = retrieveTools(prompt);
  const schema = JSON.stringify({
    type: "object", additionalProperties: false, required: ["steps"],
    properties: { steps: { type: "array", maxItems: MAX_STEPS, items: {
      type: "object", additionalProperties: false, required: ["tool", "options"],
      properties: { tool: { type: "string", enum: ids }, options: {
        type: "object", additionalProperties: { anyOf: [{ type: "string" }, { type: "number" }] },
      } },
    } } },
  });
  const messages: Message[] = [{ role: "system", content: instructions(ids) }, { role: "user", content: prompt }];
  let previous = "Invalid plan.";
  for (let attempt = 0; attempt < 2; attempt++) {
    const content = await complete(messages, schema);
    try {
      const plan = parsePlan(JSON.parse(content) as unknown);
      if (plan.steps.some(({ tool }) => !ids.includes(tool))) throw new Error("Use only tool IDs listed for this command.");
      return plan;
    } catch (error) {
      previous = error instanceof Error ? error.message : "Invalid plan.";
      messages.push({ role: "assistant", content: content.slice(0, 850) }, {
        role: "user", content: "Validation failed: " + previous + " Repair the original workflow. Return only JSON.",
      });
    }
  }
  throw new Error(previous);
}
