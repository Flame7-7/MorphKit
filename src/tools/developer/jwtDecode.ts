import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jwtDecode",
  category: "Developer",
  title: "Decode JWT",
  description: "Read the header and payload of a compact JWT. Signature verification is outside this tool.",
  aliases: ["Read token claims","Inspect a JSON Web Token"],
  keywords: ["decode","jwt"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Decode JWT"},{"prompt":"Read token claims"},{"prompt":"Inspect a JSON Web Token"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
