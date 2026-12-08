import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "sha384",
  category: "Developer",
  title: "SHA-384 digest",
  description: "Print the hexadecimal SHA-384 digest of UTF-8 input.",
  aliases: ["Calculate SHA384","SHA-384 text hash"],
  keywords: ["sha","384","digest"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"SHA-384 digest"},{"prompt":"Calculate SHA384"},{"prompt":"SHA-384 text hash"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
