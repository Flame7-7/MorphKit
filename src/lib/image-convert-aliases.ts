import type { ToolId } from "./tools";
import type { Plan } from "./workflow";

const formats = { imageJpeg: "jpeg", imageWebp: "webp" } as const;

export function legacyImageFormat(tool: ToolId) {
  return tool === "imageJpeg" || tool === "imageWebp" ? formats[tool] : undefined;
}

export function canonicalImagePlan(plan: Plan): Plan {
  if (!plan.steps.some(({ tool }) => legacyImageFormat(tool))) return plan;
  return { steps: plan.steps.map((step) => {
    const format = legacyImageFormat(step.tool);
    return format ? { tool: "imageConvert", options: { ...step.options, format } } : step;
  }) };
}
