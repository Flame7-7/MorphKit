import { defineTool } from "../types";
export { qr as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"qrCode","category":"Files","title":"Generate QR code","description":"Turn a link or text into a scannable PNG.","icon":"QrCode",
  aliases: ["Make a QR code","Generate a QR"], keywords: ["generate","code"],
  input: "text", output: "images", fields: {},
  patterns: [/\bqr(?:\s+code)?\b/i],
  exclude: /\b(?:scan|read|decode)\b/i,
  examples: [{"prompt":"Generate QR code"},{"prompt":"Make a QR code"},{"prompt":"Generate a QR"}],
});
