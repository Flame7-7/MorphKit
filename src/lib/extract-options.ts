import { toolDetails, type ToolId } from "./tools";
import type { Options } from "../tools/types";

export function extractOptions(id: ToolId, clause: string, declared: Options): Options {
  const options = { ...declared };
  const quotes = [...clause.matchAll(/"([^"]+)"|(?<![\p{L}\p{N}])'([^']+)'|“([^”]+)”/gu)].map((match) => match[1] ?? match[2] ?? match[3]);
  const visible = clause.replace(/"[^"]*"|(?<![\p{L}\p{N}])'[^']*'|“[^”]*”/gu, " ");
  const fields = Object.entries(toolDetails(id).fields);
  const textFields = fields.filter(([, field]) => field.type === "text");
  for (const [name, field] of fields) {
    if (options[name] !== undefined) continue;
    if (field.type === "select") {
      const format = /\b(?:to|into|as)\s+(?:an?\s+)?([\w-]+)/i.exec(visible)?.[1].toLowerCase();
      const selected = (name === "format" || name === "language") && field.values.find((value) => value.toLowerCase() === format);
      if (selected) options[name] = selected;
    }
    if (field.type === "number" && (field.optional || /width|height|duration|quality/i.test(name))) {
      const unit = /pixels/i.test(field.label) ? "px|pixels?" : /seconds/i.test(field.label) ? "s|seconds?" :
        /KB/i.test(field.label) ? "kb|mb" : field.label.includes("%") ? "%|percent" : undefined;
      if (!unit) continue;
      const matches = [...visible.matchAll(new RegExp("(-?\\d+(?:\\.\\d+)?)\\s*(" + unit + ")(?![a-z])", "gi"))];
      const [other] = fields.filter(([key, item]) => key !== name && item.type === "number" && item.label.includes(field.label.match(/\([^)]*\)/)?.[0] ?? field.label));
      if (matches.length === 1 && !other) {
        const value = Number(matches[0][1]) * (matches[0][2].toLowerCase() === "mb" ? 1000 : 1);
        if (Number.isInteger(value) && value >= field.min && value <= field.max) options[name] = value;
      }
    }
    if (field.type === "text" && quotes.length === textFields.length) {
      const value = quotes[textFields.findIndex(([key]) => key === name)];
      if (value && value.length <= field.max) options[name] = value;
    }
  }
  return options;
}
