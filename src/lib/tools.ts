export const categories = ["Images", "PDF", "Text", "Developer", "Files"] as const;
export type Category = (typeof categories)[number];
export type Kind = "images" | "pdfs" | "text" | "files";

type Field = 
  | { type: "number"; label: string; min: number; max: number; default: number }
  | { type: "select"; label: string; values: readonly string[]; default: string }
  | { type: "text"; label: string; max: number; default: string };

type Tool = {
  category: Category;
  title: string;
  description: string;
  icon: string;
  input: Kind;
  output: Kind;
  fields: Readonly<Record<string, Field>>;
};

const format = {
  type: "select", label: "Format", values: ["webp", "jpeg", "png"], default: "webp",
} as const;
const rotation = {
  type: "select", label: "Clockwise rotation", values: ["90", "180", "270"], default: "90",
} as const;

export const tools = {
  imageResize: {
    category: "Images", title: "Resize images", description: "Set a target width and keep the aspect ratio.", icon: "Maximize",
    input: "images", output: "images", fields: {
      width: { type: "number", label: "Width in pixels", min: 1, max: 8192, default: 1920 },
      axis: { type: "select", label: "Resize by", values: ["width", "height"], default: "width" },
    },
  },
  imageConvert: {
    category: "Images", title: "Convert images", description: "Export images as WebP, JPEG or PNG.", icon: "Image",
    input: "images", output: "images", fields: { format },
  },
  imageCompress: {
    category: "Images", title: "Compress images", description: "Adjust JPEG or WebP quality to shrink images.", icon: "Shrink",
    input: "images", output: "images", fields: {
      quality: { type: "number", label: "Quality (%)", min: 1, max: 100, default: 75 },
    },
  },
  imageRotate: {
    category: "Images", title: "Rotate images", description: "Turn each image in 90-degree increments.", icon: "RotateCw",
    input: "images", output: "images", fields: { rotation },
  },
  imageGrayscale: {
    category: "Images", title: "Grayscale images", description: "Remove color while preserving transparency.", icon: "Contrast",
    input: "images", output: "images", fields: {},
  },
  pdfMerge: {
    category: "PDF", title: "Merge PDFs", description: "Join PDFs in the order you add them.", icon: "Files",
    input: "pdfs", output: "pdfs", fields: {},
  },
  pdfExtract: {
    category: "PDF", title: "Extract PDF pages", description: "Save selected pages as a new PDF.", icon: "Scissors",
    input: "pdfs", output: "pdfs", fields: {
      pages: { type: "text", label: "Pages, e.g. 1–3, 5", max: 300, default: "1" },
    },
  },
  pdfRotate: {
    category: "PDF", title: "Rotate PDF pages", description: "Rotate every page of each selected PDF.", icon: "RotateCw",
    input: "pdfs", output: "pdfs", fields: { rotation },
  },
  imagesToPdf: {
    category: "PDF", title: "Images to PDF", description: "Make a PDF with one image per page.", icon: "FileImage",
    input: "images", output: "pdfs", fields: {},
  },
  textCount: {
    category: "Text", title: "Count words", description: "Get word, character and line counts.", icon: "ListOrdered",
    input: "text", output: "text", fields: {},
  },
  textUppercase: {
    category: "Text", title: "Uppercase text", description: "Convert all letters to uppercase.", icon: "CaseUpper",
    input: "text", output: "text", fields: {},
  },
  textLowercase: {
    category: "Text", title: "Lowercase text", description: "Convert all letters to lowercase.", icon: "CaseLower",
    input: "text", output: "text", fields: {},
  },
  textUnique: {
    category: "Text", title: "Remove duplicate lines", description: "Keep the first instance of each exact line.", icon: "ListFilter",
    input: "text", output: "text", fields: {},
  },
  textSort: {
    category: "Text", title: "Sort lines", description: "Put lines in ascending alphabetical order.", icon: "ArrowDownAZ",
    input: "text", output: "text", fields: {},
  },
  jsonFormat: {
    category: "Developer", title: "Format JSON", description: "Validate and indent JSON for readability.", icon: "Braces",
    input: "text", output: "text", fields: {
      indent: { type: "number", label: "Spaces per indent", min: 1, max: 8, default: 2 },
    },
  },
  jsonMinify: {
    category: "Developer", title: "Minify JSON", description: "Validate JSON and remove extra whitespace.", icon: "Braces",
    input: "text", output: "text", fields: {},
  },
  base64Encode: {
    category: "Developer", title: "Encode Base64", description: "Encode UTF-8 text as Base64.", icon: "Binary",
    input: "text", output: "text", fields: {},
  },
  base64Decode: {
    category: "Developer", title: "Decode Base64", description: "Read Base64-encoded UTF-8 text.", icon: "Binary",
    input: "text", output: "text", fields: {},
  },
  sha256: {
    category: "Developer", title: "Hash text", description: "Create a SHA-256 digest from text.", icon: "Fingerprint",
    input: "text", output: "text", fields: {},
  },
  qrCode: {
    category: "Files", title: "Generate QR code", description: "Turn a link or text into a scannable PNG.", icon: "QrCode",
    input: "text", output: "images", fields: {},
  },
  zipFiles: {
    category: "Files", title: "Create ZIP", description: "Bundle files or the output of a workflow.", icon: "Archive",
    input: "files", output: "files", fields: {},
  },
} as const satisfies Record<string, Tool>;

export type ToolId = keyof typeof tools;
export const toolIds = Object.keys(tools) as ToolId[];
export const kindLabels: Record<Kind, string> = {
  images: "images", pdfs: "PDFs", text: "text", files: "files",
};

export function toolDetails(id: ToolId): Tool {
  return tools[id];
}

export function accepts(input: Kind, output: Kind) {
  return input === output || input === "files";
}
