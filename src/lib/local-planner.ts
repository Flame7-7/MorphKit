import { toolDetails, toolIds } from "./tools";
import { MAX_PROMPT, MAX_STEPS, parsePlan, type Plan } from "./workflow";

type Message = { role: "system" | "user" | "assistant"; content: string };
export type Complete = (messages: Message[]) => Promise<string>;
export type PlannerProgress = { progress: number; text: string };
export type PlannerRequest = { id: number; prompt: string };
export type PlannerReply =
  | { id: number; type: "progress"; report: PlannerProgress }
  | { id: number; type: "result"; plan: unknown }
  | { id: number; type: "error"; message: string; unavailable: boolean };

const examples = [
  ["resize images to 800px wide", [{ tool: "imageResize", options: { width: 800, axis: "width" } }]],
  ["make a webp and zip it", [{ tool: "imageConvert", options: { format: "webp" } }, { tool: "zipFiles", options: {} }]],
  ["join my PDFs, then turn the pages upside down", [{ tool: "pdfMerge", options: {} }, { tool: "pdfRotate", options: { rotation: "180" } }]],
  ["pretty-print my JSON with four spaces", [{ tool: "jsonFormat", options: { indent: 4 } }]],
  ["make a QR code", [{ tool: "qrCode", options: {} }]],
  ["how long is this text?", [{ tool: "textCount", options: {} }]],
  ["extract text from a scanned PDF and count the words", [{ tool: "pdfText", options: {} }, { tool: "textCount", options: {} }]],
  ["remove the background, crop to a square, compress to 200KB, then zip it", [
    { tool: "imageBackground", options: {} }, { tool: "imageCrop", options: { aspect: "1:1" } },
    { tool: "imageCompress", options: { targetKB: 200 } }, { tool: "zipFiles", options: {} },
  ]],
] as const;

const system = [
  "Translate the user's task into a MorphKit workflow. Output only a JSON object with steps, an array of " +
    "one to " + MAX_STEPS + " objects each containing tool (exact id) and options (an object).",
  "Choose only listed operations in the requested order. Use defaults for unspecified settings. Never copy payloads or filenames into options. " +
    "Each step must accept the previous output kind (files is universal). If unsupported return an empty steps array.",
  ...toolIds.map((id) => {
    const tool = toolDetails(id);
    const options = Object.entries(tool.fields).map(([name, field]) => name + "=" +
      (field.type === "number" ? field.min + ".." + field.max + " integer" :
        field.type === "select" ? field.values.join("|") : "text up to " + field.max) + " (default " + field.default + ")");
    return id + " [" + tool.input + " → " + tool.output + "] " + tool.description + " " + options.join(", ");
  }),
  ...examples.map(([prompt, steps]) => JSON.stringify(prompt) + " → " + JSON.stringify({ steps })),
].join("\n");

export async function planWithModel(prompt: string, complete: Complete): Promise<Plan> {
  if (!prompt.trim() || prompt.length > MAX_PROMPT) throw new Error("Enter a command of up to " + MAX_PROMPT + " characters.");
  const messages: Message[] = [{ role: "system", content: system }, { role: "user", content: prompt }];
  let previous: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const content = await complete(messages);
    try {
      return parsePlan(JSON.parse(content) as unknown);
    } catch (error) {
      previous = error instanceof Error ? error.message : "Invalid plan.";
      messages.push({ role: "assistant", content: content.slice(0, 1200) }, {
        role: "user", content: "Validation failed: " + previous + " Repair the original workflow. Return only JSON.",
      });
    }
  }
  throw new Error(previous);
}
