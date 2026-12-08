import { useEffect, useState } from "react";
import { examples } from "@/lib/intent";
import { toolDetails, toolIds, type ToolId } from "@/lib/tools";

export const exampleCommands = [
  { ...examples[0], tool: "imageResize" },
  { ...examples[2], tool: "jsonFormat" },
  { ...examples[1], tool: "pdfMerge" },
  { label: "Remove background", prompt: "Remove the background", tool: "imageBackground" },
  { label: "Crop to a circle", prompt: "Make it circular", tool: "imageRound" },
  { label: "Sepia & watermark", prompt: "Sepia, round corners, add watermark 'MorphKit'", tool: "imageSepia" },
  { label: "Mirror a photo", prompt: "Flip the image horizontally", tool: "imageFlip" },
  { label: "Pixelate a photo", prompt: "Pixelate the image in 12 px blocks", tool: "imagePixelate" },
  { label: "Read a PDF", prompt: "Extract text from PDF", tool: "pdfText" },
  { label: "Extract emails", prompt: "Extract emails, remove duplicates, sort, join with commas", tool: "textExtract" },
  { label: "Title case", prompt: "Capitalize each word", tool: "textTitleCase" },
  { label: "Clean up lines", prompt: "Remove blank lines, trim the text, number the lines", tool: "textRemoveEmpty" },
  { label: "CSV to JSON", prompt: "Convert CSV to JSON", tool: "csvToJson" },
  { label: "Decode a URL", prompt: "Decode the URL", tool: "urlDecode" },
  { label: "Create ZIP", prompt: "Zip the files", tool: "zipFiles" },
  { label: "Make a GIF", prompt: "Convert video to GIF", tool: "videoConvert" },
  { label: "Extract audio", prompt: "Extract audio as WAV", tool: "videoAudio" },
] satisfies { label: string; prompt: string; tool: ToolId }[];

const placeholderCommands = [
  "Resize images to 800px wide", "Remove the background", "Extract text from PDF",
  "Pixelate the image in 12 px blocks", "Merge and rotate PDFs", "Extract emails and sort them",
  "Make this image circular", "Convert CSV to JSON", "Turn this video into a GIF",
  "Remove blank lines", "Add watermark 'MorphKit'", "Compress images to 200KB",
];

export function useCommandPlaceholder(paused: boolean) {
  const [placeholder, setPlaceholder] = useState(placeholderCommands[0]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timeout: number;
    let index = 0;
    const cycle = () => {
      const sentence = placeholderCommands[index];
      index = (index + 1) % placeholderCommands.length;
      let length = 0;
      const type = () => {
        setPlaceholder(sentence.slice(0, ++length));
        timeout = window.setTimeout(length < sentence.length ? type : cycle, length < sentence.length ? 46 : 2700);
      };
      type();
    };
    const start = () => {
      window.clearTimeout(timeout);
      if (preference.matches) setPlaceholder(placeholderCommands[0]);
      else if (!paused) timeout = window.setTimeout(cycle, 1900);
    };
    start();
    preference.addEventListener("change", start);
    return () => {
      window.clearTimeout(timeout);
      preference.removeEventListener("change", start);
    };
  }, [paused]);
  return placeholder;
}

const allSuggestions = [
  ...toolIds.map((tool) => ({ key: tool, label: toolDetails(tool).title, tool, prompt: undefined })),
  ...exampleCommands.map((example, index) => ({ ...example, key: "example-" + index })),
];

const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

function tokenScore(query: string, candidate: string) {
  if (candidate === query) return 12;
  if (candidate.startsWith(query)) return 9;
  if (query.length > 2 && candidate.includes(query)) return 6;
  if (query.length < 3) return 0;
  let index = 0;
  for (const letter of candidate) if (letter === query[index]) index++;
  return index === query.length && candidate.length - query.length <= 6 ? 3 : 0;
}

export function commandSuggestions(query: string) {
  const tokens = words(query).filter((word) => word.length > 1);
  if (!tokens.length) return [];
  const ranked = allSuggestions.map((item) => {
    const tool = toolDetails(item.tool);
    const titles = words(item.label + " " + (item.prompt ?? ""));
    const details = words(tool.description);
    const scores = tokens.map((token) => Math.max(
      ...titles.map((word) => tokenScore(token, word)),
      ...details.map((word) => tokenScore(token, word) / 2),
    ));
    const hits = scores.filter(Boolean).length;
    const score = hits >= Math.ceil(tokens.length * .6) ? scores.reduce((sum, value) => sum + value, 0) : 0;
    return { item, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  return ranked.map(({ item }) => item).filter(({ label }) => {
    const key = label.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 5);
}
