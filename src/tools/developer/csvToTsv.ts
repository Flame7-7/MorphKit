import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "csvToTsv",
  category: "Developer",
  title: "CSV to TSV",
  description: "Convert quoted CSV rows to tab-separated rows.",
  aliases: ["Convert commas to table tabs","CSV as tab-separated values"],
  keywords: ["csv","tsv"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"CSV to TSV","input":{"kind":"text","text":"a,b\n1,2"},"expect":"a\tb\n1\t2"},{"prompt":"Convert commas to table tabs"},{"prompt":"CSV as tab-separated values"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
