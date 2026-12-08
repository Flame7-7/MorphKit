import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "fileUnzip",
  category: "Files",
  title: "Unzip files",
  description: "Extract up to 24 individual files from a ZIP.",
  aliases: ["Extract a ZIP","Unpack this archive"],
  keywords: ["unzip","files"],
  input: "files",
  output: "files",
  fields: {},
  examples: [{"prompt":"Unzip files"},{"prompt":"Extract a ZIP"},{"prompt":"Unpack this archive"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
