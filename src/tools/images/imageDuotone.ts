import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageDuotone",
  category: "Images",
  title: "Duotone image",
  description: "Map luminance into a blue-purple duotone.",
  aliases: ["Apply two-tone image color","Make a duotone photo"],
  keywords: ["duotone","image"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Duotone image"},{"prompt":"Apply two-tone image color"},{"prompt":"Make a duotone photo"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
