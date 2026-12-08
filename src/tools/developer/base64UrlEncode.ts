import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "base64UrlEncode",
  category: "Developer",
  title: "Encode Base64URL",
  description: "Encode UTF-8 with the URL-safe alphabet and omit padding.",
  aliases: ["URL-safe Base64 encode","Turn text into Base64URL"],
  keywords: ["encode","base64url"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Encode Base64URL","input":{"kind":"text","text":"A"},"expect":"QQ"},{"prompt":"URL-safe Base64 encode"},{"prompt":"Turn text into Base64URL"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
