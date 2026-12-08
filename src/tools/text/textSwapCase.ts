import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSwapCase",
  category: "Text",
  title: "Swap case",
  description: "Swap uppercase and lowercase letters.",
  aliases: ["Invert letter casing","Switch upper and lowercase"],
  keywords: ["swap","case"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Swap case","input":{"kind":"text","text":"aBc!"},"expect":"AbC!"},{"prompt":"Invert letter casing"},{"prompt":"Switch upper and lowercase"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
