import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textUnicodeBold",
  category: "Text",
  title: "Unicode bold text",
  description: "Map Latin letters and digits to mathematical bold Unicode.",
  aliases: ["Make fancy bold Unicode","Convert to mathematical bold"],
  keywords: ["unicode","bold","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Unicode bold text","input":{"kind":"text","text":"Ab1"},"expect":"𝐀𝐛𝟏"},{"prompt":"Make fancy bold Unicode"},{"prompt":"Convert to mathematical bold"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
