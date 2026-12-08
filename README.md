# MorphKit

368 browser tools for files, text, media, and everyday calculations. Run a single tool or describe a workflow.

Drop in files, paste text, or start a generator. Processing stays in the browser. A model download is optional, and the built-in tools need no API key.

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open [MorphKit on port 3000](http://127.0.0.1:3000/). Press **Ctrl+K** or **⌘K** to focus the sentence, or **/** to browse tools. Try **“Resize photos to 800 px, then convert to WebP”**, drop photos anywhere on the page, and press **Enter** to run it. Edit the settings inline before running.

Each tool has its own page, such as [Text diff](http://127.0.0.1:3000/t/textDiff). Commands also support [query links](http://127.0.0.1:3000/?q=Format%20JSON). Set `MORPHKIT_SITE_URL` to your production origin for the sitemap and metadata.

For offline use, run `npm run build` and `npm start`, then visit the production app over localhost or HTTPS. The service worker caches the app shell and local assets. Run tools that use large runtimes while connected to the app so their assets can be cached. The development server does not register the service worker.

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
- The browser parser ranks aliases, keywords, and tool patterns. It uses the previous output and selected input kind to resolve nearby matches. Uncertain matches appear under **Did you mean…**.
- The optional WebGPU planner uses BM25 to retrieve a shortlist, adds two examples per tool, and restricts its JSON to those IDs. It gets one repair attempt. Zod validates every plan and its input/output chain before execution. [WebLLM API reference](https://webllm.mlc.ai/docs/user/api_reference.html).
- Browser AI downloads about 870 MB of model weights the first time it runs and caches them in IndexedDB. The seven Local AI tools share that model. The demo works with the bundled MODNet portrait model. [Quantized model manifest](https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/blob/main/tensor-cache.json).
- If explicitly enabled, TypeSafe Jev is the hosted fallback after browser AI. Without a successful AI plan, the ranked browser parser provides the fallback. Only a submitted command can go to Jev. The tool input, files, and results stay local.

Workflows accept up to 24 input files and 60 MiB total, or up to four media files and 48 MiB. Text is capped at one million characters. Images are capped at 8,192 pixels per side and 32 megapixels. PDFs must be unencrypted. Raster PDF compression and grayscale flatten pages, which removes selectable text, forms, links, and accessibility tags. A small PDF can grow when rasterized.

### Enable the optional Jev fallback

Set `TYPESAFE_API_KEY` in `.env.local`, restart the app, and open **Browse all tools → Local mode → Use TypeSafe Jev**. The key stays on the server. Press Enter or choose **Ask Jev** to permit fallback for that command. [TypeSafe quick start](https://docs.typesafe.ai/introduction/quickstart).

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

Set `MORPHKIT_BROWSER_PATH` to use an installed Chromium executable and `MORPHKIT_TEST_PORT` to set a different port. The browser suite stubs planning responses and runs real browser processing for its image, PDF, media, and ZIP fixtures.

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
| Instrument Serif and JetBrains Mono Variable | SIL OFL 1.1, self-hosted through Fontsource. [Instrument Serif](https://fontsource.org/fonts/instrument-serif) · [JetBrains Mono](https://fontsource.org/fonts/jetbrains-mono) |
| ffmpeg.wasm | MIT JavaScript wrapper. Its single-thread core incorporates FFmpeg and codec libraries under separate licenses, including GPL components. [Wrapper and build sources](https://github.com/ffmpegwasm/ffmpeg.wasm) · [FFmpeg licensing](https://ffmpeg.org/legal.html) |

The bundled demo portrait is a MorphKit asset. Additional dependency notices are distributed with the relevant packages.
