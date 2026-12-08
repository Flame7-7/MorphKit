import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonToCsv",
  category: "Developer",
  title: "JSON to CSV",
  description: "Convert an array of objects to CSV rows.",
  aliases: ["Convert JSON arrays into CSV","Export JSON objects as CSV"],
  keywords: ["json","csv"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"JSON to CSV","input":{"kind":"text","text":"[{\"a\":1},{\"a\":2}]"},"expect":"a\n1\n2"},{"prompt":"Convert JSON arrays into CSV"},{"prompt":"Export JSON objects as CSV"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
