import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "xmlMinify",
  category: "Developer",
  title: "Minify XML",
  description: "Validate XML and remove formatting whitespace.",
  aliases: ["Compact XML","Remove XML indentation"],
  keywords: ["minify","xml"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Minify XML","input":{"kind":"text","text":"<a>1</a>"},"expect":"<a>1</a>"},{"prompt":"Compact XML"},{"prompt":"Remove XML indentation"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
