import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcAspect",
  category: "Numbers & Calculators",
  title: "Aspect ratio calculator",
  description: "Enter width followed by height as positive integers.",
  aliases: ["Find ratio of image dimensions","Reduce width to height ratio"],
  keywords: ["aspect","ratio","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Aspect ratio calculator","input":{"kind":"text","text":"1920 1080"},"expect":"16:9"},{"prompt":"Find ratio of image dimensions"},{"prompt":"Reduce width to height ratio"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
