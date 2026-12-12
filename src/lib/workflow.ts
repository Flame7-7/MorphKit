import { z } from "zod";
import { accepts, kindLabels, toolDetails, toolIds, type ToolId } from "./tools";

export const MAX_STEPS = 6;
export const MAX_PROMPT = 500;
export const MAX_FILES = 24;
export const MAX_BYTES = 60 * 1024 * 1024;
export const MAX_TEXT = 1_000_000;

const optionValue = z.union([z.string(), z.number()]);
const stepSchema = z.strictObject({
  tool: z.enum(toolIds),
  options: z.record(z.string(), optionValue).default({}),
});

const planSchema = z.strictObject({
  steps: z.array(stepSchema).min(1).max(MAX_STEPS),
});

export type Step = z.output<typeof stepSchema>;
export type Plan = z.output<typeof planSchema>;
export type Source = "ai-local" | "jev" | "regex" | "semantic" | "manual";

export function hasTool(value: string): value is ToolId {
  return toolIds.some((id) => id === value);
}

export function parsePlan(value: unknown): Plan {
  const parsed = planSchema.safeParse(value);
  if (!parsed.success) throw new Error("Choose between 1 and 6 supported steps with valid settings.");

  const steps = parsed.data.steps.map((step, index) => {
    const { title, fields, input } = toolDetails(step.tool);
    if (index && step.tool === "pdfOrganize") throw new Error("Start with Organize PDF pages to choose the layout.");
    if (index && step.tool === "pdfEdit") throw new Error("Start with Edit PDF so you can mark the original pages.");
    const previous = parsed.data.steps[index - 1];
    if (previous && !accepts(input, toolDetails(previous.tool).output)) {
      throw new Error(title + " needs " + kindLabels[input] + " and cannot follow " +
        toolDetails(previous.tool).title.toLowerCase() + ".");
    }
    const validators: Record<string, z.ZodType<string | number | undefined>> = Object.fromEntries(Object.entries(fields).map(([key, field]) => {
      if (field.type === "number") {
        const number = z.number().int().min(field.min).max(field.max);
        return [key, field.optional ? number.optional() : number.default(field.default)];
      }
      if (field.type === "select") return [key, z.string().refine((option) => field.values.includes(option)).default(field.default)];
      const text = z.string();
      const normalized = field.preserveWhitespace ? text : text.trim();
      return [key, normalized.min(field.allowEmpty ? 0 : 1).max(field.max).default(field.default)];
    }));
    const options = z.strictObject(validators).safeParse(step.options);
    if (!options.success) {
      const key = String(options.error.issues[0]?.path[0] ?? "");
      const field = Object.hasOwn(fields, key) ? fields[key] : undefined;
      const range = field?.type === "number" ? " Use a whole number from " + field.min + " to " + field.max + "." : "";
      throw new Error("Check " + (field?.label.toLowerCase() ?? "the settings") + " for " + title.toLowerCase() + "." + range);
    }
    if (step.tool === "pdfExtract") parsePages(String(options.data.pages));
    if (step.tool === "imageCrop" && !/^[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(String(options.data.aspect))) {
      throw new Error("Use an aspect ratio such as 1:1 or 16:9.");
    }
    if ((step.tool === "videoTrim" || step.tool === "audioTrim") && Number(options.data.end) <= Number(options.data.start)) {
      throw new Error("The end of the clip must be after its start.");
    }
    const defined: Step["options"] = {};
    for (const [name, value] of Object.entries(options.data)) if (value !== undefined) defined[name] = value;
    return { tool: step.tool, options: defined };
  });
  return { steps };
}

export function parsePages(selection: string, total = 2000) {
  const pages = new Set<number>();
  for (const part of selection.split(",")) {
    const match = /^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/u.exec(part);
    if (!match) throw new Error("Use page numbers or ranges such as 1–3, 5.");
    const first = Number(match[1]);
    const last = Number(match[2] ?? first);
    if (first < 1 || last < first || last > total) {
      throw new Error("PDF page numbers must be in order and between 1 and " + total + ".");
    }
    for (let page = first; page <= last; page++) pages.add(page - 1);
  }
  return [...pages];
}
