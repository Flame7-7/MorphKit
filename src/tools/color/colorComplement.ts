import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorComplement",
  category: "Color",
  title: "Complementary colors",
  description: "Pair the input color with the opposite hue.",
  aliases: ["Find opposite color","Make a complementary palette"],
  keywords: ["complementary","colors"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Complementary colors","input":{"kind":"text","text":"#ff0000"},"expect":"#ff0000\n#00ffff"},{"prompt":"Find opposite color"},{"prompt":"Make a complementary palette"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
