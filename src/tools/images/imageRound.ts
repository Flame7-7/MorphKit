import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageRound","category":"Images","title":"Round corners","description":"Make corners transparent or crop to a circle at 50%.","icon":"Circle",
  aliases: ["Round off the corners to 20%","Make it circular"], keywords: ["round","corners"],
  input: "images", output: "images", fields: {"radius":{"type":"number","label":"Radius (%)","min":1,"max":50,"default":15}},
  patterns: [/\b(?:round(?: off)? (?:the )?corners|rounded|circle|circular)\b/i],
  parseOptions: parseOptions.imageRound,
  examples: [{"prompt":"Round corners"},{"prompt":"Round off the corners to 20%"},{"prompt":"Make it circular"}],
});
