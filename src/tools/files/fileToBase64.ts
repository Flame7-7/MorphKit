import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "fileToBase64",
  category: "Files",
  title: "Encode file as Base64",
  description: "Encode one file up to 750,000 bytes.",
  aliases: ["File to Base64","Convert a binary file to Base64"],
  keywords: ["encode","file","base64"],
  input: "files",
  output: "text",
  fields: {},
  examples: [{"prompt":"Encode file as Base64"},{"prompt":"File to Base64"},{"prompt":"Convert a binary file to Base64"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
