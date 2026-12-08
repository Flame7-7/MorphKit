import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorName",
  category: "Color",
  title: "Nearest color name",
  description: "Find the nearest member of a basic named color palette.",
  aliases: ["Name this hex color","Find closest named color"],
  keywords: ["nearest","color","name"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Nearest color name","input":{"kind":"text","text":"#ff0000"},"expect":"red #ff0000"},{"prompt":"Name this hex color"},{"prompt":"Find closest named color"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
