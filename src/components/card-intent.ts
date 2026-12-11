import { rankClause, splitPrompt } from "@/lib/intent";
import { accepts, toolDetails, type Kind, type ToolId } from "@/lib/tools";
import { parsePlan, type Plan } from "@/lib/workflow";
import type { ToolData } from "@/lib/runner";

const fragments = /^(?:resize|remind me|convert|convert to|compress|remove|merge|split|format|generate|extract|make|create)$/i;

export function readyCommand(command: string) {
  return Boolean(command) && !fragments.test(command) && !/(?:\b(?:then|and|to|with|into|from|for)|[;,])\s*$/i.test(command);
}

export function confident(command: string, plan: Plan, input?: Kind) {
  // Use the strong-match range for confidence without clipping the lead over another match.
  const strongMatch = 65;
  return splitPrompt(command).every((clause, i) => {
    const previous = i ? toolDetails(plan.steps[i - 1].tool).output : input;
    const [first, second] = rankClause(clause, command, previous);
    return first && Math.min(1, first.score / strongMatch) >= .55 &&
      (first.score - (second?.score ?? 0)) / strongMatch >= .15;
  });
}

export function needsRun(plan: Plan) {
  return plan.steps.some(({ tool }) => {
    const { category, input } = toolDetails(tool);
    return category === "Local AI" || category === "Media" || category === "PDF" || input === "pdfs" ||
      /imageBackground$|blurfaces|ocr/i.test(tool);
  });
}

export function inlineIntent(command: string) {
  const text = /^(sha-?256|base64 encode|uppercase|lowercase|slugify)(?:\s+(?:of\s+)?|\s*:\s*)(\S[\s\S]*)$/i.exec(command);
  if (text) {
    const tools: Record<string, ToolId> = {
      sha256: "sha256", "sha-256": "sha256", "base64 encode": "base64Encode",
      uppercase: "textUppercase", lowercase: "textLowercase", slugify: "textSlug",
    };
    const tool = tools[text[1].toLowerCase()];
    return { plan: parsePlan({ steps: [{ tool, options: {} }] }), text: text[2] };
  }
  const units: Record<string, string> = { mile: "mi", miles: "mi", kilometer: "km", kilometers: "km",
    meter: "m", meters: "m", inch: "in", inches: "in", feet: "ft", yard: "yd", yards: "yd" };
  const length = /^(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*(\w+)\s+(?:to|in)\s+(\w+)[?.]?$/i.exec(command);
  if (length) {
    const field = toolDetails("unitLength").fields.from;
    const from = units[length[2].toLowerCase()] ?? length[2].toLowerCase();
    const to = units[length[3].toLowerCase()] ?? length[3].toLowerCase();
    if (field.type === "select" && field.values.includes(from) && field.values.includes(to)) {
      return { plan: parsePlan({ steps: [{ tool: "unitLength", options: { from, to } }] }), text: length[1] };
    }
  }
  const percent = /^(?:(?:what is|calculate)\s+)?(-?\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(-?\d+(?:\.\d+)?)[?.]?$/i.exec(command);
  if (percent) return { plan: parsePlan({ steps: [{ tool: "calcPercentageOf", options: {} }] }), text: percent[1] + " " + percent[2] };
  if (/^uuid$/i.test(command)) return { plan: parsePlan({ steps: [{ tool: "generateUuid", options: {} }] }) };
  const expression = /^(?:calculate\s+)?([\d().+*/%^\s-]+)$/i.exec(command);
  if (expression && /\d\s*[+*/%^\-]\s*[-.\d(]/.test(expression[1])) {
    return { plan: parsePlan({ steps: [{ tool: "calcExpression", options: {} }] }), text: expression[1] };
  }
  if (/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(command)) {
    return { plan: parsePlan({ steps: [{ tool: "colorHex", options: {} }] }), text: command };
  }
}

export function hasInput(plan: Plan, draft?: ToolData) {
  const { input } = toolDetails(plan.steps[0].tool);
  return input === "none" || Boolean(draft && accepts(input, draft.kind) &&
    ("files" in draft ? draft.files.length : draft.kind === "text" ? draft.text.length
      : draft.kind === "textPair" && (draft.first.length || draft.second.length)));
}
