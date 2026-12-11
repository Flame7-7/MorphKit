import { deepEqual } from "node:assert/strict";
import { test } from "node:test";
import { splitPrompt } from "../src/lib/intent";

const chains = [
  ["resize photos to 800 px", "convert to WebP"], ["crop to a square", "zip it"],
  ["merge PDFs", "rotate pages 90 degrees"], ["extract pages 3–5", "zip it"],
  ["format JSON", "minify JSON"], ["remove the background", "compress to 200 KB"],
  ["trim from 1.5 to 4.2 seconds", "convert to WebM"], ["apply grayscale", "resize to 50%"],
  ["add watermark 'a, b and c'", "zip it"], ["find and replace “and then” with “after that”", "count words"],
] as const;

for (const [first, second] of chains) {
  for (const separator of [", ", " and ", ", then ", " after that "]) {
    const prompt = first + separator + second;
    test(prompt, () => deepEqual(splitPrompt(prompt), [first, second]));
  }
}

for (const prompt of [
  "my photo exceeds the upload limit, get it under 175 KB",
  "this picture is too large for the form, get it below 180 kb",
  "select pages 3, 5 and 7–9",
  "calculate 1,240 and 15%",
  "calculate days from March 2, 2024 to April 17, 2026",
  "merge photos and PDFs",
  "make it black and white",
  "find and replace 'foo, then zip it' with 'bar'",
  "crop the image, keeping the center",
  "compare speed and distance",
]) test("keeps one clause: " + prompt, () => deepEqual(splitPrompt(prompt), [prompt]));
