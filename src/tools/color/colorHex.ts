import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorHex",
  category: "Color",
  title: "Convert color to HEX",
  description: "Express the input color in six-digit HEX.",
  aliases: ["RGB to hex","HEX color converter"],
  keywords: ["convert","color","hex"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert color to HEX","input":{"kind":"text","text":"rgb(255,0,0)"},"expect":"#ff0000"},{"prompt":"RGB to hex"},{"prompt":"HEX color converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
