import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "sha512",
  category: "Developer",
  title: "SHA-512 digest",
  description: "Print the hexadecimal SHA-512 digest of UTF-8 input.",
  aliases: ["Calculate SHA512","SHA-512 text hash"],
  keywords: ["sha","512","digest"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"SHA-512 digest"},{"prompt":"Calculate SHA512"},{"prompt":"SHA-512 text hash"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
