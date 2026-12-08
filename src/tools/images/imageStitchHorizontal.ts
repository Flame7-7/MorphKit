import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageStitchHorizontal",
  category: "Images",
  title: "Stitch images horizontally",
  description: "Join images left to right at their original sizes.",
  aliases: ["Join photos side by side","Make a horizontal image strip"],
  keywords: ["stitch","images","horizontally"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Stitch images horizontally"},{"prompt":"Join photos side by side"},{"prompt":"Make a horizontal image strip"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
