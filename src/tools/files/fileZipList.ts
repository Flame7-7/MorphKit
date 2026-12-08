import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "fileZipList",
  category: "Files",
  title: "List ZIP files",
  description: "List ZIP entries without inflating their data.",
  aliases: ["Inspect a ZIP archive","Show ZIP contents"],
  keywords: ["list","zip","files"],
  input: "files",
  output: "text",
  fields: {},
  examples: [{"prompt":"List ZIP files"},{"prompt":"Inspect a ZIP archive"},{"prompt":"Show ZIP contents"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
