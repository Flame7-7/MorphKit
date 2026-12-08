import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textAlternatingCase",
  category: "Text",
  title: "Alternating case",
  description: "Alternate lowercase and uppercase letters.",
  aliases: ["Alternate letter casing","Make mocking text"],
  keywords: ["alternating","case"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Alternating case","input":{"kind":"text","text":"Abc!d"},"expect":"aBc!D"},{"prompt":"Alternate letter casing"},{"prompt":"Make mocking text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
