import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageResize","category":"Images","title":"Resize images","description":"Resize by width, height, or percentage while keeping the aspect ratio.",
  aliases: ["Resize a photo to 800px wide","Make the image half the size"], keywords: ["resize","images"],
  input: "images", output: "images", fields: {"width":{"type":"number","label":"Width in pixels","min":1,"max":8192,"default":1920},"axis":{"type":"select","label":"Resize by","values":["width","height","percent"],"default":"width"},"percent":{"type":"number","label":"Scale (%)","min":1,"max":400,"default":50,"optional":true}},
  patterns: [/\b(?:resize|downsample|scale)\b|\bhalf (?:the |its )?size\b|\d+\s*(?:px|pixels?)?\s*wide\b|\bchange (?:the )?(?:image )?dimensions\b/i],
  parseOptions: parseOptions.imageResize,
  examples: [{"prompt":"Resize images"},{"prompt":"Resize a photo to 800px wide"},{"prompt":"Make the image half the size"}],
});
