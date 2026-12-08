import { defineTool } from "../types";
export { background as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageBackground","category":"Images","title":"Remove background","description":"Cut out a person and export a transparent PNG.","icon":"Scan",
  aliases: ["Remove the background","Make a transparent background"], keywords: ["remove","background"],
  input: "images", output: "images", fields: {},
  patterns: [/\b(?:remove|erase|cut out|delete)\b.*\bbackground\b|\btransparent background\b/i],
  examples: [{"prompt":"Remove background"},{"prompt":"Remove the background"},{"prompt":"Make a transparent background"}],
});
