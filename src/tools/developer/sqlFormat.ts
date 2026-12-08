import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "sqlFormat",
  category: "Developer",
  title: "Format SQL",
  description: "Uppercase common SQL keywords and break major clauses onto lines.",
  aliases: ["Indent SQL clauses","Beautify a SQL query"],
  keywords: ["format","sql"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Format SQL","input":{"kind":"text","text":"select x from t"},"expect":"SELECT x\nFROM t"},{"prompt":"Indent SQL clauses"},{"prompt":"Beautify a SQL query"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
