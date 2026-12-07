# MorphKit

AI file toolbox that runs entirely in your browser. No uploads, no API keys.

> Demo GIF placeholder — command → portrait cutout → square crop → 200 KB → ZIP.

Click **Try the demo** to see the command card grow into a four-step workflow. MorphKit processes an included portrait, then shows a before-and-after slider and a ZIP download link.

- Plan multi-step workflows with a browser language model and edit the steps before running.
- Remove portrait backgrounds, blur faces, crop, resize, or compress images to a maximum size.
- Read printed English from images and scanned PDFs, or pull selectable text from PDFs.
- Trim and compress video, convert it to GIF, MP4 or WebM, or extract MP3 and WAV audio.
- Compare image results, scrub media previews, and send compatible outputs to the next tool.

## How it works

The command card shows an instant regex preview while a dedicated Web Worker loads or runs the Qwen2.5 1.5B instruct model through WebLLM. The model receives the tool registry and examples, returns JSON, and gets one retry on invalid output. Zod validates the settings and checks each step against the preceding output. The source badge shows `ai-local`, `jev`, or `regex`.

WebLLM needs WebGPU and sufficient device memory. The first model download takes time, and WebLLM caches the weights in IndexedDB. If local AI cannot plan a command, MorphKit can use configured, explicitly enabled Jev on submission, then the regex planner. Regex also gives a quick preview during the cold start. The built-in demo uses its known command with the regex planner to keep the demonstration independent of the large language model download. Real MODNet inference removes the background.

The runner processes files in the browser. Heavy runtimes load on demand. The production service worker stores the app shell and lazily fetched local assets. A tool's assets must be loaded at least once before using it offline. [WebLLM worker documentation](https://webllm.mlc.ai/docs/user/advanced_usage.html#using-workers).

## Run it

Use Node.js 22.18 or later.

~~~sh
npm ci
npm run dev
~~~

Open [MorphKit on port 3000](http://127.0.0.1:3000). Use **Ctrl+K** or **⌘K** to reach the command field, or press **/** to open the tool library. Try “Resize images to 1080p, convert to WebP, compress to 75%, then download as a ZIP.” The four steps appear in the command card while you type. Choose PNG, JPEG or WebP files, and run the workflow.

For an offline-capable build, run the following commands. Visit it once while the app is reachable so the service worker can cache the full app. Use a modern browser on localhost or HTTPS. The development server does not register the service worker.

~~~sh
npm run build
npm start
~~~

## Tools

| Area | Operations |
| --- | --- |
| Images | Resize by width, height or percent, crop, remove portrait backgrounds, blur faces, OCR, convert PNG/JPEG/WebP, compress by quality or KB, rotate, grayscale |
| PDF | Merge, extract selected pages or text, rotate pages, create a PDF from images |
| Media | Compress or trim video, convert to MP4/WebM/GIF, extract MP3/WAV audio |
| Text | Count words/characters/lines, uppercase, lowercase, deduplicate exact lines, sort lines |
| Developer | Format and minify JSON, encode/decode UTF-8 Base64, compute a SHA-256 digest |
| Files | Generate a PNG QR code, create a ZIP archive |

Use “then” between steps. Use the tool library for direct access, and the **Steps** panel to adjust settings or add a compatible tool. Targeted image compression searches encoder quality for a result at or below the requested KB. Resize first when the target cannot be reached at the original dimensions. PDF extraction and merging copy pages. Document-level structures such as bookmarks may be lost.

Workflows support up to six steps, 24 files, 60 MiB of input and one million characters of text. Video and audio workflows support up to four files and 48 MiB total. Canvas images are limited to 8,192 pixels per side and 32 megapixels, and background removal accepts up to 16 megapixels. PDFs must be unencrypted. Page editing supports up to 2,000 pages and text extraction supports up to 20. Face detection can miss faces, so review the results.

## Use TypeSafe Jev

Browser AI is the default. To enable the Jev fallback, obtain a key in the [TypeSafe console](https://console.typesafe.ai), copy `.env.example` to `.env.local`, and set `TYPESAFE_API_KEY`. Restart the server, open **Local mode**, and check **Use TypeSafe Jev**. The toggle applies to the current page session.

The server uses the official TypeSafe JavaScript SDK and its Choice primitive to classify each clause against the tool registry in a single request. MorphKit derives settings locally from the command text, validates the steps and checks that the output of each step fits the next. Unsupported or uncertain decisions, missing credentials, timeouts and service errors fall back to the local parser. The server applies an in-process request limit. Put a publicly reachable Jev-enabled instance behind access controls and an appropriate shared rate limiter before exposing your API quota. [TypeSafe quick start](https://docs.typesafe.ai/introduction/quickstart), [Choice reference](https://docs.typesafe.ai/primitives/choice).

Typing stays in the browser. Press Enter or choose **Ask Jev** to permit the fallback to send the current command if local AI cannot plan it and the server has a key. Files, tool input text, and results stay in the browser. Keep sensitive contents in the tool input area. The server reads the key from its environment.

## Verify

~~~sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

Set `MORPHKIT_BROWSER_PATH` to use an installed Chromium executable. Set `MORPHKIT_TEST_PORT` if port 7312 is already in use. The production browser suite stubs language model and Jev responses. It runs real media processing, including portrait matting, OCR and video conversion.

## Licensing and credits

MorphKit uses the MIT license and has its own interface and implementations. ShapeShift inspired the intent-driven interface. Its repository is MIT-licensed. JellyKit inspired browser-local processing. Its public site and creator links did not provide a verifiable source license as of December 6, 2026, so the project contains no JellyKit code or assets. [ShapeShift license](https://raw.githubusercontent.com/anishfn/shapeshift/main/LICENSE), [JellyKit](https://jellykit.site/), [JellyKit author](https://www.abhinavjha.site/).

The official TypeSafe JavaScript SDK package is MIT-licensed. Jev is accessed as a hosted service. Third-party package and font notices ship in their respective packages. [SDK license](https://github.com/typesafe-ai/typesafe-sdk-js/blob/main/LICENSE), [npm package](https://www.npmjs.com/package/@typesafe-ai/sdk).

The generated demo portrait is a MorphKit asset. WebLLM uses the Apache-2.0 Qwen2.5 1.5B instruct weights in MLC format. The bundled MODNet ONNX weights, MediaPipe BlazeFace model, and English tessdata_fast weights are Apache-2.0. Their license copies are under `public/models`. [Qwen model](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) · [MLC build](https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC) · [MODNet](https://huggingface.co/Xenova/modnet) · [BlazeFace model card](https://storage.googleapis.com/mediapipe-assets/MediaPipe%20BlazeFace%20Model%20Card%20%28Short%20Range%29.pdf) · [English OCR data](https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0).

The ffmpeg.wasm JavaScript wrapper is MIT. The single-thread core includes FFmpeg and codec libraries under their own licenses, including GPL components. PDF.js, Tesseract.js, and MediaPipe are Apache-2.0. [FFmpeg source and core build](https://github.com/ffmpegwasm/ffmpeg.wasm) · [FFmpeg legal information](https://ffmpeg.org/legal.html) · [PDF.js](https://github.com/mozilla/pdf.js) · [Tesseract.js](https://github.com/naptha/tesseract.js) · [MediaPipe](https://github.com/google-ai-edge/mediapipe).
