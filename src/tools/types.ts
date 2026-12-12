import type { Step } from "../lib/workflow";

export const categories = ["Images", "PDF", "Text", "Developer", "Files", "Media", "Ciphers & Encodings",
  "Numbers & Calculators", "Color", "Generators", "Local AI"] as const;
export type Category = typeof categories[number];
export type FileKind = "images" | "pdfs" | "files" | "video" | "audio";
export type OutputKind = FileKind | "text";
export type Kind = OutputKind | "none" | "textPair";
export type ToolResult = { kind: "text"; text: string } | { kind: FileKind; files: File[]; layout?: import("./pdf/pdfOrganize").Sheet[]; annotations?: import("../lib/pdf-annotations").Annotation[] };
export type ToolData = ToolResult | { kind: "none" } | { kind: "textPair"; first: string; second: string };
export type Options = Record<string, string | number>;

export type Field =
  | { type: "number"; label: string; min: number; max: number; default: number; optional?: boolean }
  | { type: "select"; label: string; values: readonly string[]; default: string }
  | { type: "text"; label: string; max: number; default: string; preserveWhitespace?: boolean; allowEmpty?: boolean };

type Example = { prompt: string; options?: Options; input?: ToolData; expect?: string };

export type ToolMetadata = {
  id: string;
  category: Category;
  title: string;
  description: string;
  aliases: readonly string[];
  keywords: readonly string[];
  input: Kind;
  output: OutputKind;
  fields: Readonly<Record<string, Field>>;
  patterns?: readonly RegExp[];
  exclude?: RegExp;
  context?: RegExp;
  parseOptions?: (clause: string) => Options;
  execution?: "page";
  beta?: boolean;
  examples: readonly Example[];
};

export type RunContext = {
  signal?: AbortSignal;
  onProgress?: (report: { progress: number; text: string }) => void;
  generateText?: (instruction: string, input: string, signal: AbortSignal,
    progress: NonNullable<RunContext["onProgress"]>) => Promise<string>;
};
export type RunTool = (step: Step, data: ToolData, context?: RunContext) => Promise<ToolResult>;

export const defineTool = (metadata: ToolMetadata): ToolMetadata => metadata;

export function requireText(data: ToolData) {
  if (data.kind !== "text") throw new Error("Add input text.");
  return data.text;
}

export function requireFiles(data: ToolData) {
  if ("files" in data) return data.files;
  throw new Error("Choose a file.");
}

export function splitTextPair(text: string): { kind: "textPair"; first: string; second: string } | undefined {
  const separator = /\r?\n[ \t]*---[ \t]*\r?\n/.exec(text);
  if (separator) return { kind: "textPair", first: text.slice(0, separator.index), second: text.slice(separator.index + separator[0].length) };
}
