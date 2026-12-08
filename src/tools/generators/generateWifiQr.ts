import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateWifiQr",
  category: "Generators",
  title: "Generate WiFi QR",
  description: "Create a PNG QR code from network settings.",
  aliases: ["Wi-Fi network QR code","Make a QR for WiFi login"],
  keywords: ["generate","wifi"],
  input: "none",
  output: "images",
  fields: {"name":{"type":"text","label":"Network name","max":120,"default":"Guest"},"password":{"type":"text","label":"Password","max":120,"default":"example-password"},"authentication":{"type":"select","label":"Authentication","values":["WPA","WEP","nopass"],"default":"WPA"}},
  examples: [{"prompt":"Generate WiFi QR"},{"prompt":"Wi-Fi network QR code"},{"prompt":"Make a QR for WiFi login"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
