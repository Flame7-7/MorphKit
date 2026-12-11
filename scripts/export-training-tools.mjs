import { writeFile } from "node:fs/promises";
import { toolDetails, toolIds } from "../src/lib/tools.ts";

if (!process.argv[2]) throw new Error("Provide an output path for the registry-only training manifest.");
const rows = Object.fromEntries(toolIds.map((id) => {
  const { title, description, aliases, input } = toolDetails(id);
  return [id, { text: [title, description, ...aliases].join(". "), input }];
}));
await writeFile(process.argv[2], JSON.stringify(rows, null, 2) + "\n");
