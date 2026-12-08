import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageQrRead",
  category: "Images",
  title: "Read QR code from image",
  description: "Decode the first QR code found in each selected image.",
  aliases: ["Scan a QR image","Decode a QR from a photo"],
  keywords: ["read","code","from","image"],
  input: "images",
  output: "text",
  fields: {},
  examples: [{"prompt":"Read QR code from image"},{"prompt":"Scan a QR image"},{"prompt":"Decode a QR from a photo"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
