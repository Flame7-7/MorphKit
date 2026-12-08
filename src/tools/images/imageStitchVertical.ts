import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageStitchVertical",
  category: "Images",
  title: "Stitch images vertically",
  description: "Stack images top to bottom at their original sizes.",
  aliases: ["Stack photos vertically","Make a vertical image strip"],
  keywords: ["stitch","images","vertically"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Stitch images vertically"},{"prompt":"Stack photos vertically"},{"prompt":"Make a vertical image strip"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
