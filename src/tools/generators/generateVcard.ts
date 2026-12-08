import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateVcard",
  category: "Generators",
  title: "Generate vCard file",
  description: "Create a vCard file with a name, email, and phone number.",
  aliases: ["Make a contact card file","Create a VCF contact"],
  keywords: ["generate","vcard","file"],
  input: "none",
  output: "files",
  fields: {"name":{"type":"text","label":"Full name","max":120,"default":"Avery Example"},"email":{"type":"text","label":"Email","max":120,"default":"avery@example.test"},"phone":{"type":"text","label":"Phone","max":80,"default":"+1 555 0100"}},
  examples: [{"prompt":"Generate vCard file"},{"prompt":"Make a contact card file"},{"prompt":"Create a VCF contact"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
