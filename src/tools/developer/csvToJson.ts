import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"csvToJson","category":"Developer","title":"CSV to JSON","description":"Convert CSV rows to JSON objects using the headers.","icon":"Table2",
  aliases: ["Convert CSV into JSON","Make JSON from CSV"], keywords: ["json"],
  input: "text", output: "text", fields: {},
  patterns: [/\bcsv\b.*\bjson\b|\bjson\b.*\bfrom\b.*\bcsv\b/i],
  examples: [{"prompt":"CSV to JSON"},{"prompt":"Convert CSV into JSON"},{"prompt":"Make JSON from CSV"}],
});
