# MorphKit

AI file toolbox that runs entirely in your browser. No uploads, no API keys.

Type a sentence to build a workflow across 373 tools for images, PDFs, media, text, developer tasks, and calculations.

[**Watch MorphKit Studio in 42 seconds**](docs/launch/studio/morphkit-studio-x.mp4) · [Captions](docs/launch/studio/captions.srt) · [Recording instructions](docs/launch/RECORDING.md)

[![MorphKit Studio editing a portrait](docs/launch/studio/thumbnail.jpg)](docs/launch/studio/morphkit-studio-x.mp4)

[Watch the original four live commands in 43 seconds](docs/launch/showcase/demo.mp4) to see MorphKit process a photo offline, convert units, generate a UUID, and format JSON. [Square cut](docs/launch/showcase/demo-square.mp4) · [Captions](docs/launch/showcase/captions.srt) · [Single-workflow walkthrough](docs/launch/slow/demo.mp4) · [GIF preview](docs/launch/demo.gif)

![MorphKit command bar, file picker and local shortcuts](docs/file-home.png)

[Mobile homepage](docs/file-home-mobile.png) · [Photo editor](docs/photo-editor.png) · [Data table](docs/table-preview.png)

## Open Studio

Choose **Open Studio** on the command bar or **Edit workflow** beneath a recognized command. On phones, the menu next to the workspace title switches editors. Use **Full screen** for a larger canvas. Export edits before switching editors.

[![The YouTube recipe after a real local run](docs/studio-1280.png)](docs/studio-1280.png)

[Phone layout](docs/studio-360.png)

- **Workflows** lets you drag or move up to six compatible steps. Select a finished step to inspect its output. Undo and redo cover step and setting changes. Save recipes by name, remember tool settings or opt in to a local draft.
- **YouTube thumbnail** cuts out a portrait, fills the background, resizes, adds editable headline text and exports JPEG. **Social media pack** creates square, 4∶5 and 9∶16 JPEGs in a ZIP. **Document submission** adjusts contrast, compresses the page images and runs English OCR with automatic deskew to keep text searchable in the PDF.
- **Batch** processes files individually, including a chosen folder of up to 250 files and 300 MiB. Normal per-file tool limits apply. Cancel or retry individual entries and download results separately or as a ZIP up to 150 MiB. Use {name}, {n}, {tool}, {result} and {part} in filenames. Folder paths are flattened.
- **Photo** supports freeform cropping, drawing, text and background replacement. **PDF** fills standard form fields, places signature marks and images, and compares rendered pages. Marks do not provide certificate signing.
- **Media** edits up to four playable audio or video files of the same kind, 48 MiB total. Split and reorder clips, change speed, add one burned-in subtitle per video clip, adjust fades, normalize and reduce noise. Export up to 12 clips or 10 minutes as WAV or MP4 at up to 1280 pixels on the long edge.
- **Documents** previews Markdown, reads English text from scans, and exports passive HTML, plain PDF, Markdown or text. **Developer** offers a JSON tree, code comparison and a worker-backed regex playground. **Design** includes gradients, contrast checks and a restricted inline SVG editor. **Data** edits tables, charts values and removes duplicates.
- **Preferences** sets your starting category and shortcuts, manages offline packs and offers installation where supported. The installed app can register as a file opener in browsers supporting the File Handling API. You can always use the file picker.

Saved recipes include settings, such as captions, but exclude source files and input text. Opt-in text workspace drafts include your text in local browser storage. Export before clearing site data. Photo, PDF and media sessions are temporary.

## Use the morphing command card

The command starts as a single field. As you type, the same card expands with controls for the recognized tool. Image edits and text transformations run locally as you make changes. PDF, media and model-powered tools show a **Run** button. Drop files anywhere to attach them or see compatible tools.

Type a tool name or a task into the command bar. When a list of matches appears, use the arrow keys and Enter to pick one.

1. Type `Resize photos to 800 px, then convert to WebP`. Drag the width left or right, click it to type a value, or focus it and use the arrow keys. Select the conversion step to change the output format.
2. Drop files anywhere on the page or use the file picker in the card. Dropping a photo or PDF into an empty editor offers compatible tools.
3. Compare image results with the before-and-after slider, download files, or copy text. Press **Enter** to submit a heavy command or copy a live text result. Press **Esc** to reset the card.

Select **All tools** or press **/** from the empty command bar to search the catalogue or open privacy and planner settings. **Most used** ranks tools by completed runs in this browser and shows starter tools when there is no history. **Ctrl+K** or **⌘K** focuses the editor. **Tab** moves between controls and **Escape** clears the command.

The header link opens Cornellia’s Buy Me a Coffee profile. Set `NEXT_PUBLIC_MORPHKIT_COFFEE_URL` before building to use another profile.

| Try this command | What it does |
| --- | --- |
| `Merge PDFs and rotate them 90 degrees` | Joins the PDFs in file order and rotates the pages. |
| `Remove the background, crop to a square, compress to 200KB, then zip it` | Runs a four-step image workflow and returns a ZIP. |
| `Find and replace 'draft' with 'final' in text` | Turns both quoted strings into editable controls and replaces matches in the input. |
| `Convert this video to GIF` | Converts a video with the browser's FFmpeg runtime. |

## Pick a workspace

The homepage offers 66 shortcuts across 11 categories. Choose a category beside Recipes, or use the category menu on a phone. All tools still opens the full catalog.

| Try | What you can do |
| --- | --- |
| `Edit photos` | Adjust brightness, contrast and saturation, center-crop, rotate, mirror and export a batch. Save individual images or download a ZIP. |
| `Trim audio` or `Trim video` | Preview a selected range when working with one playable file. Start and end are whole seconds in the first ten minutes. |
| `CSV to JSON` or `JSON to CSV` | Search rows, sort by a column, and save a filtered CSV. The original output stays available. |
| `10 kg to pounds`, `100 C to F`, `2 GB to MB` | Convert directly in the command bar. Swap units while keeping the input number. |
| `Generate random color palette` | Copy individual swatches or save CSS custom properties. |
| `Clean whitespace` | Apply a text transformation, save the result or send it to a second tool, such as Remove duplicate lines. |

The table preview handles delimited results and JSON arrays of objects up to one million characters and 100 columns. JSON previews also have a 250,000-cell limit. **Save view as CSV** exports all matching rows and prefixes formula-like cells with an apostrophe. The standard save action preserves the original result.

## Start with a file

Choose files in the command bar, drop them anywhere, or paste a screenshot. MorphKit suggests actions based on the file type and how many files you picked. For example, one PDF offers editing and organizing, while several PDFs offer merging. For CSV, JSON, TXT, LOG and Markdown files up to 1 MB, choose a text action to read the file into the input pane. File contents stay separate from the command.

- **Organize PDF pages** handles one document of up to 500 pages. Drag pages or select a thumbnail and use Move earlier, Move later, Rotate, Duplicate, Delete and Undo. Save a new copy. Bookmarks, interactive forms and digital signatures may be lost.
- **Edit PDF** adds text, highlights and hand-drawn marks. It leaves existing text in place. Typed notes support Western European characters. Handwriting is a visual mark only. For sensitive content, use the separate redaction tool and verify the exported file.
- **Use result in another tool** passes output files directly to the next tool in memory. Download any copies you want to keep before leaving the page.

![Five-page PDF arranged in the MorphKit page organizer](docs/pdf-organizer.png)

Switch between **Most used**, **Recent** and **Favorites** on the homepage. Use **Save** in All tools to add a favorite. These lists store tool preferences in this browser and contain no file content.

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
| Images | 63 | Batch photo editor, background removal, ICO, filters, sprites, animated GIF, and QR reading |
| PDF | 31 | Visual page organization, annotations, page numbers, raster compression, N-up, OCR, and searchable text redaction (beta) |
| Text | 55 | Case conversion, word frequency, cleanup, and line diff |
| Developer | 59 | YAML and XML conversion, checksums, regex, and code formatting |
| Files | 12 | ZIP, file hashes, renaming, and deduplication |
| Media | 27 | Video frames, clip joining, volume, and waveform export |
| Ciphers & Encodings | 19 | Morse, UTF-8 encodings, Caesar, and Vigenère |
| Numbers & Calculators | 63 | Units, percentages, statistics, dates, and arithmetic |
| Color | 15 | Channel conversion, contrast, and palettes |
| Generators | 22 | UUIDs, Code 128 and EAN-13 barcodes, sample data, and calendar files |
| Local AI | 7 | Summaries, grammar, tone, sentiment, keywords, outlines, and translation |
| **Total** | **373** | |

Create up to six compatible steps. In a two-input tool, paste both values with a line containing only `---` between them, or fill the two fields separately. Favorites and recents are stored on the current device when browser storage is available.

## How it works

### From command to result

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        Editor["Command bar and file picker"] --> Split["Split the command into clauses"]
        Split --> Lexical["Lexical scorer and tool patterns"]
        Split --> Semantic["MiniLM search worker"]
        Index["Quantized tool index"] --> Semantic
        Lexical --> Rank["Apply hard cues and check confidence"]
        Semantic --> Rank
        Corrections["Local corrections"] --> Rank
        Rank -->|"Confident match"| Options["Extract options"]
        Rank -->|"Low confidence"| Choices["Show three choices and Browse"]
        Choices --> Options
        Options --> Validate["Zod validates fields and step compatibility"]
        Validate --> Runner["Run tools in a worker or the browser page"]
        Files["Attached files or text"] --> Runner
        Runner --> Results["Intermediate previews and final result"]
    end
    Split -.->|"Opt-in command text only"| Jev["Next.js server and TypeSafe Jev"]
    Jev --> Validate
```

The lexical scorer supplies matches while the semantic worker warms up. Exact tool cues can outweigh semantic similarity. For example, `crop to square, then zip it` becomes two operations. The crop runner returns images, which become the ZIP runner's input. Attached files and tool-panel text stay in the browser. A local correction can influence a future match and is only exported when you choose **Export my corrections**.

### Build assets and offline loading

```mermaid
flowchart LR
    Tools["Tool definitions"] --> Registry["Generated TypeScript registry"]
    Registry --> Build["Embedding build script"]
    Build --> Index["Int8 vectors and index metadata"]
    Registry --> Site["Next.js pages and lazy tool chunks"]
    Site --> Cache["Versioned service worker cache"]
    Index --> Cache
    Model["Bundled MiniLM weights"] --> ModelCache["Browser model cache"]
    Cache --> App["Command bar and tools"]
    ModelCache --> Search["Semantic search worker"]
```

The committed index is built from registry titles, descriptions, aliases and examples. Run `npm run build:embeddings` after changing that text. The service worker precaches the small index with the app shell. Large tool runtimes and model weights load separately. Smart mode is off by default. Its real accuracy remains unmeasured because WebLLM initialization timed out during the hardware benchmark.

- Each tool exports metadata and a runner from one file under `src/tools`. A generated registry lets the command interface read tool metadata and load implementations when needed.
- The editor turns matches into text, parameter tokens, file slots, and step separators. It preserves the underlying sentence as you edit and validates token changes against the tool registry.
- The scoring parser answers immediately. After a short delay a worker loads the bundled 23 MB MiniLM encoder. It ranks tool descriptions by meaning, with strong lexical cues taking priority where applicable. Attached file types restrict candidates, and uncertain matches can offer three choices. The worker receives command text locally. See [held-out scores](docs/parser-eval.md).
- TypeSafe Jev is opt-in. Zod validates options and input compatibility before execution.
- The runner processes tool input, files and results on the device. Background removal uses the local MODNet model.

JPEG-to-PDF embeds the original compressed image and applies EXIF orientation on the page. AVIF export appears when the browser canvas can encode it. The 2× upscaler uses resampling. PDF text redaction covers matching text runs and rasterizes affected pages, removing selectable text on those pages. The beta works with searchable text and handles basic PDFs. Inspect the saved file before sharing it.

Workflows accept up to 24 input files and 60 MiB total, or up to four media files and 48 MiB. Text is capped at one million characters. Images are capped at 8,192 pixels per side and 32 megapixels. PDFs must be unencrypted. Raster PDF compression and grayscale flatten pages, which removes selectable text, forms, links, and accessibility tags. A small PDF can grow when rasterized.

### Enable the optional Jev fallback

Set `TYPESAFE_API_KEY` in `.env.local`, restart the app, and open **Browse tools → Local mode → Use TypeSafe Jev**. The key stays on the server. When enabled, a submitted command can be sent to Jev if the local planner has no valid plan. Attached files, text entered in a tool's input panel, and results stay on the device. [TypeSafe quick start](https://docs.typesafe.ai/introduction/quickstart).

## Add a tool in five minutes

### Human benchmark

Run `npm run bench:human` to open the development-only human benchmark at `http://127.0.0.1:7320/bench`. A participant sees 30 task descriptions and can export the commands they would use. Save that export as `tests/fixtures/human-phrasings.json` and evaluate it with `npm run eval:semantic -- public/search --human`. The free-text answer is kept for review and excluded from scoring.

### Registry setup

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
npm run eval:parser:heldout
npm run check:bundle
npx playwright install chromium
npm run test:e2e
```

[Parser evaluation](docs/parser-eval.md) · [Bundle size](docs/bundle-size.md) · [Scope and verification limits](docs/verification-limits.md) · [Launch report](REPORT.md)

Set `MORPHKIT_BROWSER_PATH` to use an installed Chromium executable and `MORPHKIT_TEST_PORT` to set a different port. The browser suite covers inline editing, keyboard and IME input, drag-and-drop, and offline reloads. It stubs AI planning responses and runs real processing for its image, PDF, media, and ZIP fixtures.

Run `npm run demo:record` to build, serve, record, and verify the launch demo. [Recording instructions](docs/launch/RECORDING.md)

## Licensing and credits

MorphKit is MIT-licensed. ShapeShift inspired the command interface, and JellyKit inspired browser-local utilities. MorphKit contains its own implementations and design. [ShapeShift license](https://raw.githubusercontent.com/anishfn/shapeshift/main/LICENSE) · [JellyKit](https://jellykit.site/).

| Component | License |
| --- | --- |
| TypeSafe JavaScript SDK | MIT. [SDK repository](https://github.com/typesafe-ai/typesafe-sdk-js) |
| WebLLM, Qwen2.5 1.5B, MODNet, BlazeFace, English tessdata_fast | Apache-2.0. Bundled model notices are under `public/models`. [Qwen model](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) · [MODNet](https://huggingface.co/Xenova/modnet) · [English OCR data](https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0) |
| PDF.js, Tesseract.js, MediaPipe, jsQR 1.4.0 | Apache-2.0. [PDF.js](https://github.com/mozilla/pdf.js) · [jsQR](https://github.com/cozmo/jsQR) |
| js-yaml 5.5.0, fast-xml-parser 5.12.1, Marked 18.4.0 | MIT. [js-yaml](https://github.com/nodeca/js-yaml) · [fast-xml-parser](https://github.com/NaturalIntelligence/fast-xml-parser) · [Marked](https://github.com/markedjs/marked) |
| Prettier 3.10.2, noble-hashes 2.0.1, gifenc 1.0.3 | MIT. [Prettier](https://github.com/prettier/prettier) · [noble-hashes](https://github.com/paulmillr/noble-hashes) · [gifenc](https://github.com/mattdesl/gifenc) |
| JsBarcode 3.12.3 | MIT. [JsBarcode](https://github.com/lindell/JsBarcode) |
| Terser 5.44.1 | BSD-2-Clause. [Terser](https://github.com/terser/terser) |
| Inter and JetBrains Mono Variable | SIL OFL 1.1, self-hosted through Fontsource. [Inter](https://fontsource.org/fonts/inter) · [JetBrains Mono](https://fontsource.org/fonts/jetbrains-mono) |
| ffmpeg.wasm | MIT JavaScript wrapper. Its single-thread core incorporates FFmpeg and codec libraries under separate licenses, including GPL components. [Wrapper and build sources](https://github.com/ffmpegwasm/ffmpeg.wasm) · [FFmpeg licensing](https://ffmpeg.org/legal.html) |

The bundled portrait used in browser tests is a MorphKit asset. Additional dependency notices are distributed with the relevant packages.
