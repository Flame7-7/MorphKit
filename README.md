# MorphKit

MorphKit is a browser-based toolbox with 368 tools for images, PDFs, media, text, developer tasks, and calculations. Type a sentence to build a workflow, edit its settings in place, and run it on your device. The built-in tools work without an API key.

![MorphKit expanding a command into an image resizer, then formatting JSON in the same card](docs/morphkit.gif)

## Use the morphing command card

The command starts as a single field. As you type, the card expands in place with controls for the recognized tool. Image tasks accept dropped files and show adjustable parameters. Text tasks open an editor, and media tasks preview the attached clip. Use the **+** button to start with a file.

Hover over an example or focus it with Tab to preview its command. Click the example or press Enter while it has focus to start editing it.

1. Type `Resize photos to 800 px, then convert to WebP`. When MorphKit recognizes the command, the file reference, width, and format become inline controls. Drag the width left or right, click it to type a value, or focus it and use the arrow keys. Open the format dropdown to change the output.
2. Drop files anywhere on the page or use the inline file slot. A drop into an empty editor suggests a starter sentence based on the file type. Text tools show an input area when they need one.
3. Press **Enter** or select **Run**. The sentence becomes a receipt with the elapsed time and output size. Compare images with the before-and-after slider, download the result (a ZIP for multiple outputs), or copy a text result.

Use **/** to browse and search the tool catalogue. Selecting a tool inserts its starter sentence. **Ctrl+K** or **⌘K** focuses the editor. **Tab** moves between inline controls, and **Escape** exits a token edit.

| Try this command | What it does |
| --- | --- |
| `Merge PDFs and rotate them 90 degrees` | Joins the PDFs in file order and rotates the pages. |
| `Remove the background, crop to a square, compress to 200KB, then zip it` | Runs a four-step image workflow and returns a ZIP. |
| `Find and replace 'draft' with 'final' in text` | Turns both quoted strings into editable controls and replaces matches in the input. |
| `Convert this video to GIF` | Converts a video with the browser's FFmpeg runtime. |

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open the app on port 3000. [Local preview](http://127.0.0.1:3000/).

Each tool has a dedicated URL that opens the same editor with a starter sentence. The home page also accepts a `q` query parameter. Set `MORPHKIT_SITE_URL` to your production origin for sitemap and preview metadata. [Tool page example](http://127.0.0.1:3000/t/textDiff) · [Command link example](http://127.0.0.1:3000/?q=Format%20JSON).

### Use it offline

```sh
npm run build
npm start
```

Open the production app once over localhost or HTTPS to let the service worker cache the interface and fonts. While connected, open tools that need large runtimes or models and let their downloads finish. After that, their cached assets are available offline. Service worker caching runs in the production build.

## Tool catalogue

| Category | Tools | Examples |
| --- | ---: | --- |
| Images | 63 | Background removal, ICO, filters, sprites, animated GIF, and QR reading |
| PDF | 27 | Page numbers, raster compression, N-up, OCR, and metadata |
| Text | 55 | Case conversion, word frequency, cleanup, and line diff |
| Developer | 59 | YAML and XML conversion, checksums, regex, and code formatting |
| Files | 12 | ZIP, file hashes, renaming, and deduplication |
| Media | 27 | Video frames, clip joining, volume, and waveform export |
| Ciphers & Encodings | 19 | Morse, UTF-8 encodings, Caesar, and Vigenère |
| Numbers & Calculators | 63 | Units, percentages, statistics, dates, and arithmetic |
| Color | 15 | Channel conversion, contrast, and palettes |
| Generators | 21 | UUIDs, QR codes, sample data, and calendar files |
| Local AI | 7 | Summaries, grammar, tone, sentiment, keywords, outlines, and translation |
| **Total** | **368** | |

Create up to six compatible steps. In a two-input tool, paste both values with a line containing only `---` between them, or fill the two fields separately. Favorites and recents are stored on the current device when browser storage is available.

## How it works

- Each tool exports metadata and a runner from one file under `src/tools`. A generated registry lets the command interface read tool metadata and load implementations when needed.
- The editor turns matches into text, parameter tokens, file slots, and step separators. It preserves the underlying sentence as you edit and validates token changes against the tool registry.
- The scoring parser can show a preview while browser AI starts. It ranks tool aliases and patterns using the input type and the output of the prior step. Ambiguous commands offer alternatives below the sentence.
- On submission, the planner can use the local WebGPU model, then TypeSafe Jev when explicitly enabled, then the scoring parser. The local model gets a shortlist of permitted tools and one repair attempt. Zod validates tool options and compatibility before the runner executes a plan. [WebLLM API reference](https://webllm.mlc.ai/docs/user/api_reference.html).
- The runner processes tool input, files, and results on the device. Browser AI downloads about 870 MB of model weights on first use and caches them in IndexedDB. The seven Local AI tools share that model. MODNet handles background removal locally. [Quantized model manifest](https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/blob/main/tensor-cache.json).

Workflows accept up to 24 input files and 60 MiB total, or up to four media files and 48 MiB. Text is capped at one million characters. Images are capped at 8,192 pixels per side and 32 megapixels. PDFs must be unencrypted. Raster PDF compression and grayscale flatten pages, which removes selectable text, forms, links, and accessibility tags. A small PDF can grow when rasterized.

### Enable the optional Jev fallback

Set `TYPESAFE_API_KEY` in `.env.local`, restart the app, and open **Browse tools → Local mode → Use TypeSafe Jev**. The key stays on the server. When enabled, a submitted command can be sent to Jev if the local planner has no valid plan. Attached files, text entered in a tool's input panel, and results stay on the device. [TypeSafe quick start](https://docs.typesafe.ai/introduction/quickstart).

## Add a tool in five minutes

1. Copy the [tool template](docs/tool-template.ts.txt) to `src/tools/<category>/<toolId>.ts`. Match the file name to the tool ID.
2. Give the tool a clear title, aliases, fields, input/output types, and at least three distinct example prompts. Add an input and expected result to examples that can run in the unit suite. Keep large dependencies inside a dynamic import in `run`.
3. Run `npm run build:registry`, then `npm test` and `npm run eval:parser`. The development and production builds also regenerate the index.
4. Open `/t/<toolId>` and run the tool with representative input.

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run eval:parser
npm run check:bundle
npx playwright install chromium
npm run test:e2e
```

[Parser evaluation](docs/parser-eval.md) · [Bundle size](docs/bundle-size.md) · [Scope and verification limits](docs/verification-limits.md)

Set `MORPHKIT_BROWSER_PATH` to use an installed Chromium executable and `MORPHKIT_TEST_PORT` to set a different port. The browser suite covers inline editing, keyboard and IME input, drag-and-drop, and offline reloads. It stubs AI planning responses and runs real processing for its image, PDF, media, and ZIP fixtures.

## Licensing and credits

MorphKit is MIT-licensed. ShapeShift inspired the command interface, and JellyKit inspired browser-local utilities. MorphKit contains its own implementations and design. [ShapeShift license](https://raw.githubusercontent.com/anishfn/shapeshift/main/LICENSE) · [JellyKit](https://jellykit.site/).

| Component | License |
| --- | --- |
| TypeSafe JavaScript SDK | MIT. [SDK repository](https://github.com/typesafe-ai/typesafe-sdk-js) |
| WebLLM, Qwen2.5 1.5B, MODNet, BlazeFace, English tessdata_fast | Apache-2.0. Bundled model notices are under `public/models`. [Qwen model](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) · [MODNet](https://huggingface.co/Xenova/modnet) · [English OCR data](https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0) |
| PDF.js, Tesseract.js, MediaPipe, jsQR 1.4.0 | Apache-2.0. [PDF.js](https://github.com/mozilla/pdf.js) · [jsQR](https://github.com/cozmo/jsQR) |
| js-yaml 5.5.0, fast-xml-parser 5.12.1, Marked 18.4.0 | MIT. [js-yaml](https://github.com/nodeca/js-yaml) · [fast-xml-parser](https://github.com/NaturalIntelligence/fast-xml-parser) · [Marked](https://github.com/markedjs/marked) |
| Prettier 3.10.2, noble-hashes 2.0.1, gifenc 1.0.3 | MIT. [Prettier](https://github.com/prettier/prettier) · [noble-hashes](https://github.com/paulmillr/noble-hashes) · [gifenc](https://github.com/mattdesl/gifenc) |
| Terser 5.44.1 | BSD-2-Clause. [Terser](https://github.com/terser/terser) |
| JetBrains Mono Variable | SIL OFL 1.1, self-hosted through Fontsource. [JetBrains Mono](https://fontsource.org/fonts/jetbrains-mono) |
| ffmpeg.wasm | MIT JavaScript wrapper. Its single-thread core incorporates FFmpeg and codec libraries under separate licenses, including GPL components. [Wrapper and build sources](https://github.com/ffmpegwasm/ffmpeg.wasm) · [FFmpeg licensing](https://ffmpeg.org/legal.html) |

The bundled portrait used in browser tests is a MorphKit asset. Additional dependency notices are distributed with the relevant packages.
