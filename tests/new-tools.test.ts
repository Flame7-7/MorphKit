import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyLocal } from "../src/lib/intent";
import { runText } from "../src/lib/text-tools";
import type { ToolId } from "../src/lib/tools";
import type { Step } from "../src/lib/workflow";

const phrases = {
  imageFlip: ["Flip it horizontally", "Mirror the photo", "Flip it upside down"],
  imageSepia: ["Sepia", "Give it a vintage look", "Make this photo retro"],
  imageInvert: ["Invert the colors", "Make a photo negative", "Invert this picture"],
  imageAdjust: ["Brighten by 30%", "Make it darker", "Increase contrast by 120%"],
  imagePixelate: ["Pixelate in 14 px blocks", "Pixelize the picture", "Turn it into a mosaic"],
  imageRound: ["Round off the corners to 20%", "Make it circular", "Use rounded edges"],
  imageWatermark: ["Add watermark 'MorphKit'", "Watermark with Sample at 45% opacity", "Stamp the image with “Draft”"],
  textTitleCase: ["Title case", "Capitalize each word", "Make the heading title-case"],
  textReverse: ["Reverse the lines", "Flip the lines", "Reverse line order"],
  textRemoveEmpty: ["Remove blank lines", "Drop empty rows", "Delete whitespace-only lines"],
  textTrim: ["Trim the text", "Clean up whitespace", "Collapse repeated spaces"],
  textSlug: ["Slugify this", "Make a URL slug", "Turn this title into a slug"],
  textNumber: ["Number the lines", "Add line numbers", "Number each of these lines"],
  textExtract: ["Extract emails", "Find URLs", "Pull the numbers out"],
  textJoin: ["Join lines with pipes", "Make it comma separated", "Put the text on one line"],
  urlEncode: ["URL encode", "Encode the URL", "Percent encoding"],
  urlDecode: ["URL decode", "Decode this URL", "Unescape the URL"],
  csvToJson: ["CSV to JSON", "Make JSON from CSV", "Convert this CSV into JSON"],
} satisfies Partial<Record<ToolId, [string, string, string]>>;

for (const [tool, requests] of Object.entries(phrases)) {
  test("regex recognizes three phrasings for " + tool, () => {
    for (const request of requests) assert.equal(classifyLocal(request).steps[0].tool, tool, request);
  });
}

test("new parser options and quoting survive chained commands", () => {
  assert.deepEqual(classifyLocal("Extract emails, remove duplicates, sort, join with commas").steps.map(({ tool }) => tool),
    ["textExtract", "textUnique", "textSort", "textJoin"]);
  assert.deepEqual(classifyLocal("Sepia, round corners, add watermark 'MorphKit', zip it").steps.map(({ tool }) => tool),
    ["imageSepia", "imageRound", "imageWatermark", "zipFiles"]);
  assert.deepEqual(classifyLocal("Add watermark 'Red, white and blue' at 30% opacity then zip it").steps[0].options,
    { text: "Red, white and blue", opacity: 30 });
  assert.deepEqual(classifyLocal("Watermark 'Never find emails at 30% opacity'").steps[0],
    { tool: "imageWatermark", options: { text: "Never find emails at 30% opacity", opacity: 70 } });
  assert.equal(classifyLocal(phrases.imageFlip[2]).steps[0].options.direction, "vertical");
  assert.equal(classifyLocal(phrases.imageAdjust[0]).steps[0].options.brightness, 30);
  assert.equal(classifyLocal(phrases.imageAdjust[1]).steps[0].options.brightness, -25);
  assert.equal(classifyLocal(phrases.imageAdjust[2]).steps[0].options.contrast, 100);
  assert.equal(classifyLocal("contrast -40%").steps[0].options.contrast, -40);
  assert.equal(classifyLocal("make the image 35% brighter").steps[0].options.brightness, 35);
  assert.equal(classifyLocal(phrases.imagePixelate[0]).steps[0].options.size, 14);
  assert.equal(classifyLocal(phrases.imageRound[1]).steps[0].options.radius, 50);
  assert.equal(classifyLocal(phrases.textExtract[1]).steps[0].options.kind, "links");
  assert.equal(classifyLocal(phrases.textJoin[0]).steps[0].options.separator, "pipe");
});

const transforms: { tool: ToolId; input: string; expected: string; options?: Step["options"] }[] = [
  { tool: "textTitleCase", input: "éCOLE d'ART\nsEOFIRST", expected: "École D'art\nSeofirst" },
  { tool: "textReverse", input: "first\r\nsecond\nthird", expected: "third\nsecond\nfirst" },
  { tool: "textRemoveEmpty", input: "first\r\n \t\r\nsecond\n", expected: "first\nsecond" },
  { tool: "textTrim", input: "  first\t word  \r\n   \n second  ", expected: "first word\n\nsecond" },
  { tool: "textSlug", input: "  Déjà vu & São Paulo! ", expected: "deja-vu-sao-paulo" },
  { tool: "textNumber", input: "one\r\ntwo\nthree", expected: "1. one\n2. two\n3. three" },
  { tool: "textExtract", options: { kind: "emails" }, input: "A@x.com, a@x.com and b@x.net", expected: "A@x.com\nb@x.net" },
  { tool: "textExtract", options: { kind: "links" }, input: "(https://site.test/x), https://site.test/x www.site.test", expected: "https://site.test/x\nwww.site.test" },
  { tool: "textExtract", options: { kind: "numbers" }, input: "-2.5, +4, -2.5 and 3e6", expected: "-2.5\n+4\n3e6" },
  { tool: "textJoin", options: { separator: "comma" }, input: "one\ntwo", expected: "one, two" },
  { tool: "textJoin", options: { separator: "space" }, input: "one\ntwo", expected: "one two" },
  { tool: "textJoin", options: { separator: "pipe" }, input: "one\ntwo", expected: "one | two" },
  { tool: "textJoin", options: { separator: "dash" }, input: "one\ntwo", expected: "one - two" },
  { tool: "urlEncode", input: "café + ?", expected: "caf%C3%A9%20%2B%20%3F" },
  { tool: "urlDecode", input: "caf%C3%A9%20%2B%20%3F", expected: "café + ?" },
];

for (const { tool, input, expected, options = {} } of transforms) {
  test(tool + " transforms real input " + JSON.stringify(options), async () => {
    assert.equal(await runText({ tool, options }, input), expected);
  });
}

test("CSV handles CRLF, escaped quotes, multiline fields, and unique header keys", async () => {
  const step = { tool: "csvToJson", options: {} } as const;
  assert.deepEqual(JSON.parse(await runText(step, 'name,note,name,name_2,\r\nAda,"She said ""hi"", twice.\r\nNext",Lovelace,alias,\r\n')),
    [{ name: "Ada", note: 'She said "hi", twice.\r\nNext', name_3: "Lovelace", name_2: "alias", column_5: "" }]);
  await assert.rejects(runText(step, 'name,note\r\nAda,"unfinished'), /closing quote/);
  await assert.rejects(runText(step, "name,note\nAda"), /different number of fields/);
  await assert.rejects(runText({ tool: "urlDecode", options: {} }, "invalid%xy"), /complete percent escapes/);
  await assert.rejects(runText({ tool: "textExtract", options: { kind: "emails" } }, "no contacts"), /No emails found/);
});
