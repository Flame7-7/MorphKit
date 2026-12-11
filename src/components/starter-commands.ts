export const starterCommands = [
  ["Resize photos", "Resize photos to 800 px wide"],
  ["Merge PDFs", "Merge these PDFs"],
  ["Format JSON", "Format JSON with 2 spaces"],
  ["Extract emails", "Extract emails from text"],
  ["Video to GIF", "Convert this video to GIF"],
  ["Extract audio", "Extract audio as WAV"],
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
