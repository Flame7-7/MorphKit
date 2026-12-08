import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcFuelEconomy",
  category: "Numbers & Calculators",
  title: "Convert fuel economy",
  description: "Convert between US miles per gallon and litres per 100 kilometres.",
  aliases: ["MPG to liters per 100 km","Fuel consumption unit conversion"],
  keywords: ["convert","fuel","economy"],
  input: "text",
  output: "text",
  fields: {"direction":{"type":"select","label":"Direction","values":["to L/100 km","to mpg"],"default":"to L/100 km"}},
  examples: [{"prompt":"Convert fuel economy","input":{"kind":"text","text":"23.5214583"},"expect":"10 L/100 km"},{"prompt":"MPG to liters per 100 km"},{"prompt":"Fuel consumption unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
