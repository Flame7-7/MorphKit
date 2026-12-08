import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "tsvToCsv",
  category: "Developer",
  title: "TSV to CSV",
  description: "Convert quoted tab-separated rows to CSV.",
  aliases: ["Make CSV from tabs","Tab-separated values to CSV"],
  keywords: ["tsv","csv"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"TSV to CSV","input":{"kind":"text","text":"a\tb\n1\t2"},"expect":"a,b\n1,2"},{"prompt":"Make CSV from tabs"},{"prompt":"Tab-separated values to CSV"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
