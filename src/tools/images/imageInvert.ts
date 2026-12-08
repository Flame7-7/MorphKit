import { defineTool } from "../types";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageInvert","category":"Images","title":"Invert colors","description":"Create a color negative.","icon":"Contrast",
  aliases: ["Make a photo negative","Invert this picture"], keywords: ["invert","colors"],
  input: "images", output: "images", fields: {},
  patterns: [/\b(?:invert|negative)\b/i],
  examples: [{"prompt":"Invert colors"},{"prompt":"Make a photo negative"},{"prompt":"Invert this picture"}],
});
