import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "base64UrlDecode",
  category: "Developer",
  title: "Decode Base64URL",
  description: "Decode unpadded URL-safe Base64 as UTF-8.",
  aliases: ["URL-safe Base64 decode","Turn Base64URL into text"],
  keywords: ["decode","base64url"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Decode Base64URL","input":{"kind":"text","text":"QQ"},"expect":"A"},{"prompt":"URL-safe Base64 decode"},{"prompt":"Turn Base64URL into text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
