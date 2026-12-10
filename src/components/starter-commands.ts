export const starterCommands = [
  ["Resize photos", "Resize photos to 800 px wide", "Width · 800 px"],
  ["Merge PDFs", "Merge these PDFs", "PDF + PDF → PDF"],
  ["Format JSON", "Format JSON with 2 spaces", "Indent · 2 spaces"],
  ["Extract emails", "Extract emails from text", "Text → addresses"],
  ["Video to GIF", "Convert this video to GIF", "Video → GIF"],
  ["Extract audio", "Extract audio as WAV", "Video → WAV"],
] as const;

export const idleCommands = [
  ...starterCommands.map(([, sentence]) => sentence),
  "Remove the background from photos",
  "Convert this PDF to images",
  "Rotate photos 90 degrees",
  "Sort lines alphabetically",
  "Find and replace 'draft' with 'final' in text",
  "Create a ZIP from these files",
  "Generate a QR code",
  "Convert colors from HEX to RGB",
];
