import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageAdjust","category":"Images","title":"Adjust brightness and contrast","description":"Lighten, darken, or change contrast.","icon":"SlidersHorizontal",
  aliases: ["Brighten by 30%","Make it darker"], keywords: ["adjust","brightness","contrast"],
  input: "images", output: "images", fields: {"brightness":{"type":"number","label":"Brightness","min":-100,"max":100,"default":0},"contrast":{"type":"number","label":"Contrast","min":-100,"max":100,"default":0}},
  patterns: [/\b(?:brighten|lighten|darken|brighter|lighter|darker|brightness|contrast)\b/i],
  parseOptions: parseOptions.imageAdjust,
  examples: [{"prompt":"Adjust brightness and contrast"},{"prompt":"Brighten by 30%"},{"prompt":"Make it darker"}],
});
