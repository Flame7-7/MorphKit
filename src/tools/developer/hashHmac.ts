import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "hashHmac",
  category: "Developer",
  title: "HMAC-SHA256",
  description: "Enter the secret first and the message second to calculate an HMAC.",
  aliases: ["Sign text with HMAC","Calculate keyed SHA256"],
  keywords: ["hmac","sha256"],
  input: "textPair",
  output: "text",
  fields: {},
  examples: [{"prompt":"HMAC-SHA256"},{"prompt":"Sign text with HMAC"},{"prompt":"Calculate keyed SHA256"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
