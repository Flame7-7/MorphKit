import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pixelUnits",
  category: "Developer",
  title: "Convert px rem em",
  description: "Convert em, rem, and px with a configurable base size.",
  aliases: ["CSS length unit converter","Convert pixels to rem"],
  keywords: ["convert","rem"],
  input: "text",
  output: "text",
  fields: {"root":{"type":"number","label":"Base font size (px)","min":1,"max":128,"default":16},"to":{"type":"select","label":"Output unit","values":["px","rem","em"],"default":"rem"}},
  examples: [{"prompt":"Convert px rem em","input":{"kind":"text","text":"32px"},"expect":"2rem"},{"prompt":"CSS length unit converter"},{"prompt":"Convert pixels to rem"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
