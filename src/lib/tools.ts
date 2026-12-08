export const categories = ["Images", "PDF", "Text", "Developer", "Files", "Media"] as const;
export type Category = (typeof categories)[number];
export type Kind = "images" | "pdfs" | "text" | "files" | "video" | "audio";

type Field = 
  | { type: "number"; label: string; min: number; max: number; default: number; optional?: boolean }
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
    category: "Images", title: "Resize images", description: "Resize by width, height, or percentage while keeping the aspect ratio.", icon: "Maximize",
    input: "images", output: "images", fields: {
      width: { type: "number", label: "Width in pixels", min: 1, max: 8192, default: 1920 },
      axis: { type: "select", label: "Resize by", values: ["width", "height", "percent"], default: "width" },
      percent: { type: "number", label: "Scale (%)", min: 1, max: 400, default: 50, optional: true },
    },
  },
  imageConvert: {
    category: "Images", title: "Convert images", description: "Export images as WebP, JPEG or PNG.", icon: "Image",
    input: "images", output: "images", fields: { format },
  },
  imageCompress: {
    category: "Images", title: "Compress images", description: "Adjust JPEG or WebP quality or set a maximum output size in KB.", icon: "Shrink",
    input: "images", output: "images", fields: {
      quality: { type: "number", label: "Quality (%)", min: 1, max: 100, default: 75 },
      targetKB: { type: "number", label: "Target KB (optional)", min: 1, max: 20000, default: 200, optional: true },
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
  imageFlip: {
    category: "Images", title: "Flip image", description: "Mirror pixels horizontally or vertically.", icon: "FlipHorizontal2",
    input: "images", output: "images", fields: {
      direction: { type: "select", label: "Direction", values: ["horizontal", "vertical"], default: "horizontal" },
    },
  },
  imageSepia: {
    category: "Images", title: "Sepia filter", description: "Apply a warm vintage tone.", icon: "Palette",
    input: "images", output: "images", fields: {},
  },
  imageInvert: {
    category: "Images", title: "Invert colors", description: "Create a color negative.", icon: "Contrast",
    input: "images", output: "images", fields: {},
  },
  imageAdjust: {
    category: "Images", title: "Adjust brightness and contrast", description: "Lighten, darken, or change contrast.", icon: "SlidersHorizontal",
    input: "images", output: "images", fields: {
      brightness: { type: "number", label: "Brightness", min: -100, max: 100, default: 0 },
      contrast: { type: "number", label: "Contrast", min: -100, max: 100, default: 0 },
    },
  },
  imagePixelate: {
    category: "Images", title: "Pixelate image", description: "Replace detail with a mosaic of color blocks.", icon: "Grid2X2",
    input: "images", output: "images", fields: {
      size: { type: "number", label: "Block size (px)", min: 2, max: 100, default: 12 },
    },
  },
  imageRound: {
    category: "Images", title: "Round corners", description: "Make corners transparent or crop to a circle at 50%.", icon: "Circle",
    input: "images", output: "images", fields: {
      radius: { type: "number", label: "Radius (%)", min: 1, max: 50, default: 15 },
    },
  },
  imageWatermark: {
    category: "Images", title: "Add text watermark", description: "Stamp white text in the bottom-right corner.", icon: "Stamp",
    input: "images", output: "images", fields: {
      text: { type: "text", label: "Watermark text", max: 40, default: "MorphKit" },
      opacity: { type: "number", label: "Opacity (%)", min: 5, max: 100, default: 70 },
    },
  },
  imageCrop: {
    category: "Images", title: "Crop images", description: "Crop around a center point to a ratio such as 1:1 or 16:9.", icon: "Crop",
    input: "images", output: "images", fields: {
      aspect: { type: "text", label: "Aspect ratio", max: 9, default: "1:1" },
      centerX: { type: "number", label: "Horizontal center (%)", min: 0, max: 100, default: 50 },
      centerY: { type: "number", label: "Vertical center (%)", min: 0, max: 100, default: 50 },
    },
  },
  imageBackground: {
    category: "Images", title: "Remove background", description: "Cut out a person and export a transparent PNG.", icon: "Scan",
    input: "images", output: "images", fields: {},
  },
  imageBlurFaces: {
    category: "Images", title: "Blur faces", description: "Detect faces and blur the areas around them.", icon: "ScanFace",
    input: "images", output: "images", fields: {
      strength: { type: "number", label: "Blur radius", min: 5, max: 80, default: 28 },
    },
  },
  imageOcr: {
    category: "Images", title: "Read text from images", description: "Recognize English text in images with OCR.", icon: "ScanText",
    input: "images", output: "text", fields: {},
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
  pdfText: {
    category: "PDF", title: "Extract PDF text", description: "Read text, using English OCR on image-only pages.", icon: "ScanText",
    input: "pdfs", output: "text", fields: {},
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
  textTitleCase: {
    category: "Text", title: "Title case", description: "Capitalize the start of each word.", icon: "CaseUpper", input: "text", output: "text", fields: {},
  },
  textReverse: {
    category: "Text", title: "Reverse lines", description: "Reverse the order of lines.", icon: "ArrowDownUp", input: "text", output: "text", fields: {},
  },
  textRemoveEmpty: {
    category: "Text", title: "Remove empty lines", description: "Drop lines containing only whitespace.", icon: "ListFilter", input: "text", output: "text", fields: {},
  },
  textTrim: {
    category: "Text", title: "Clean whitespace", description: "Trim each line and collapse horizontal spaces.", icon: "AlignLeft", input: "text", output: "text", fields: {},
  },
  textSlug: {
    category: "Text", title: "Slugify text", description: "Make a lowercase URL slug without diacritics.", icon: "Link2", input: "text", output: "text", fields: {},
  },
  textNumber: {
    category: "Text", title: "Number lines", description: "Prefix each line with its line number.", icon: "ListOrdered", input: "text", output: "text", fields: {},
  },
  textExtract: {
    category: "Text", title: "Extract matches", description: "Find unique emails, links, or numbers in text.", icon: "ScanText", input: "text", output: "text", fields: {
      kind: { type: "select", label: "Find", values: ["emails", "links", "numbers"], default: "emails" },
    },
  },
  textJoin: {
    category: "Text", title: "Join lines", description: "Join lines on one line with a separator.", icon: "AlignLeft", input: "text", output: "text", fields: {
      separator: { type: "select", label: "Separator", values: ["comma", "space", "pipe", "dash"], default: "comma" },
    },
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
  urlEncode: {
    category: "Developer", title: "URL encode", description: "Percent-encode a URL component.", icon: "Link2", input: "text", output: "text", fields: {},
  },
  urlDecode: {
    category: "Developer", title: "URL decode", description: "Decode percent escapes in text.", icon: "Link2", input: "text", output: "text", fields: {},
  },
  csvToJson: {
    category: "Developer", title: "CSV to JSON", description: "Convert CSV rows to JSON objects using the headers.", icon: "Table2", input: "text", output: "text", fields: {},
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
  videoCompress: {
    category: "Media", title: "Compress video", description: "Re-encode as MP4 at a smaller resolution and a chosen quality.", icon: "Shrink",
    input: "video", output: "video", fields: {
      quality: { type: "number", label: "Compression (CRF)", min: 18, max: 40, default: 28 },
      height: { type: "number", label: "Maximum height (px)", min: 144, max: 2160, default: 720 },
    },
  },
  videoTrim: {
    category: "Media", title: "Trim video", description: "Export the time range between a start and an end in seconds.", icon: "Scissors",
    input: "video", output: "video", fields: {
      start: { type: "number", label: "Start (seconds)", min: 0, max: 600, default: 0 },
      end: { type: "number", label: "End (seconds)", min: 1, max: 600, default: 10 },
    },
  },
  videoConvert: {
    category: "Media", title: "Convert video", description: "Convert a video file to MP4, WebM, or an animated GIF.", icon: "Video",
    input: "video", output: "video", fields: {
      format: { type: "select", label: "Video format", values: ["mp4", "webm", "gif"], default: "mp4" },
    },
  },
  videoAudio: {
    category: "Media", title: "Extract audio", description: "Extract a video's audio as an MP3 or WAV file.", icon: "AudioLines",
    input: "video", output: "audio", fields: {
      format: { type: "select", label: "Audio format", values: ["mp3", "wav"], default: "mp3" },
    },
  },
} as const satisfies Record<string, Tool>;

export type ToolId = keyof typeof tools;
export const toolIds = Object.keys(tools) as ToolId[];
export const kindLabels: Record<Kind, string> = {
  images: "images", pdfs: "PDFs", text: "text", files: "files", video: "video", audio: "audio",
};

export const acceptsFiles: Partial<Record<Kind, string>> = {
  images: "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp",
  pdfs: "application/pdf,.pdf",
  video: "video/*,image/gif,.mp4,.webm,.mov,.m4v,.mkv,.avi,.gif",
  audio: "audio/*,.mp3,.wav,.ogg,.m4a,.opus,.flac",
};

export function toolDetails(id: ToolId): Tool {
  return tools[id];
}

export function accepts(input: Kind, output: Kind) {
  return input === output || input === "files";
}
