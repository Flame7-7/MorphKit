import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorTriad",
  category: "Color",
  title: "Triadic colors",
  description: "Create three hues spaced 120° apart.",
  aliases: ["Three evenly spaced colors","Make a triadic palette"],
  keywords: ["triadic","colors"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Triadic colors","input":{"kind":"text","text":"#ff0000"},"expect":"#ff0000\n#00ff00\n#0000ff"},{"prompt":"Three evenly spaced colors"},{"prompt":"Make a triadic palette"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
