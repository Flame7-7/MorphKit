import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorContrast",
  category: "Color",
  title: "Color contrast ratio",
  description: "Calculate the contrast ratio of two colors and check AA for normal text.",
  aliases: ["WCAG contrast checker","Compare foreground and background"],
  keywords: ["color","contrast","ratio"],
  input: "textPair",
  output: "text",
  fields: {},
  examples: [{"prompt":"Color contrast ratio","input":{"kind":"textPair","first":"#fff","second":"#000"},"expect":"21.00:1\nAA normal text: Pass"},{"prompt":"WCAG contrast checker"},{"prompt":"Compare foreground and background"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
