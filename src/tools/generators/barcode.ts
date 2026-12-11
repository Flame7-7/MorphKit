import { defineTool, requireText, type RunTool } from "../types";

export const metadata = defineTool({
  id: "barcode",
  category: "Generators",
  title: "Generate barcode",
  description: "Make a PNG barcode in Code 128 or EAN-13.",
  aliases: ["Create a Code 128 barcode", "Make an EAN-13 barcode"],
  keywords: ["barcode", "EAN", "Code 128"],
  input: "text",
  output: "images",
  fields: { format: { type: "select", label: "Format", values: ["code128", "ean13"], default: "code128" } },
  patterns: [/\b(?:barcodes?|ean[- ]?13|code[- ]?128)\b/i],
  exclude: /\b(?:scan|read|decode)\b/i,
  parseOptions: (clause) => /\bean[- ]?13\b/i.test(clause) ? { format: "ean13" } : { format: "code128" },
  examples: [
    { prompt: "Generate barcode" },
    { prompt: "Create a Code 128 barcode" },
    { prompt: "Make an EAN-13 barcode" },
  ],
  execution: "page",
});

export const run: RunTool = async (step, data) => {
  const value = requireText(data);
  const ean = step.options.format === "ean13";
  if (ean && !/^\d{12,13}$/.test(value)) throw new Error("EAN-13 needs 12 digits or 13 with a valid check digit.");
  if (!ean && !/^[\x20-\x7e]{1,120}$/.test(value)) throw new Error("Code 128 accepts up to 120 printable ASCII characters.");
  const { default: JsBarcode } = await import("jsbarcode");
  const canvas = document.createElement("canvas");
  try {
    JsBarcode(canvas, value, { format: ean ? "EAN13" : "CODE128", margin: 24 });
  } catch {
    throw new Error(ean ? "The EAN-13 check digit is invalid." : "Could not encode this Code 128 barcode.");
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not export the barcode PNG.");
  return { kind: "images", files: [new File([blob], ean ? "ean13.png" : "code128.png", { type: "image/png" })] };
};
