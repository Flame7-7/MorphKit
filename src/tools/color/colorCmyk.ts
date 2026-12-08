import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorCmyk",
  category: "Color",
  title: "Convert color to CMYK",
  description: "Calculate approximate CMYK channel percentages.",
  aliases: ["RGB to CMYK","CMYK color converter"],
  keywords: ["convert","color","cmyk"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert color to CMYK","input":{"kind":"text","text":"#ff0000"},"expect":"cmyk(0%, 100%, 100%, 0%)"},{"prompt":"RGB to CMYK"},{"prompt":"CMYK color converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
