import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageGrain",
  category: "Images",
  title: "Add image grain",
  description: "Add random grain to the image channels.",
  aliases: ["Apply film grain","Add noise to a photo"],
  keywords: ["add","image","grain"],
  input: "images",
  output: "images",
  fields: {"amount":{"type":"number","label":"Amount","min":0,"max":100,"default":35}},
  examples: [{"prompt":"Add image grain"},{"prompt":"Apply film grain"},{"prompt":"Add noise to a photo"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
