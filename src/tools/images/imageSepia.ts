import { defineTool } from "../types";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageSepia","category":"Images","title":"Sepia filter","description":"Apply a warm vintage tone.","icon":"Palette",
  aliases: ["Give it a vintage look","Make this photo retro"], keywords: ["sepia","filter"],
  input: "images", output: "images", fields: {},
  patterns: [/\b(?:sepia|vintage|retro)\b/i],
  examples: [{"prompt":"Sepia filter"},{"prompt":"Give it a vintage look"},{"prompt":"Make this photo retro"}],
});
