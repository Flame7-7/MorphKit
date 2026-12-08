import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfWatermark",
  category: "PDF",
  title: "Add PDF watermark",
  description: "Stamp translucent text across every page.",
  aliases: ["Stamp a PDF document","Mark pages with a PDF watermark"],
  keywords: ["add","pdf","watermark"],
  input: "pdfs",
  output: "pdfs",
  fields: {"text":{"type":"text","label":"Text","max":160,"default":"DRAFT"},"size":{"type":"number","label":"Font size","min":6,"max":92,"default":14}},
  examples: [{"prompt":"Add PDF watermark"},{"prompt":"Stamp a PDF document"},{"prompt":"Mark pages with a PDF watermark"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
