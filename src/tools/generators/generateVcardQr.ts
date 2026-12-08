import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateVcardQr",
  category: "Generators",
  title: "Generate vCard QR",
  description: "Create a QR PNG from a vCard.",
  aliases: ["Contact card QR code","Make a QR for a contact"],
  keywords: ["generate","vcard"],
  input: "none",
  output: "images",
  fields: {"name":{"type":"text","label":"Full name","max":120,"default":"Avery Example"},"email":{"type":"text","label":"Email","max":120,"default":"avery@example.test"},"phone":{"type":"text","label":"Phone","max":80,"default":"+1 555 0100"}},
  examples: [{"prompt":"Generate vCard QR"},{"prompt":"Contact card QR code"},{"prompt":"Make a QR for a contact"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
