# MorphKit

MorphKit is a browser toolbox that transforms the command field into a working tool as you type. Keep typing to add steps, review the settings, add your files or text, then run the workflow locally.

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
| Images | Resize by width or height, convert PNG/JPEG/WebP, adjust JPEG or WebP compression quality, rotate, grayscale |
| PDF | Merge, extract selected pages, rotate pages, create a PDF from images |
| Text | Count words/characters/lines, uppercase, lowercase, deduplicate exact lines, sort lines |
| Developer | Format and minify JSON, encode/decode UTF-8 Base64, compute a SHA-256 digest |
| Files | Generate a PNG QR code, create a ZIP archive |

The local parser recognizes common verbs and simple settings such as “1080p,” “75%,” and “pages 1–3, 5.” Use “then” between steps. Use the tool library for direct access, and the **Steps** panel to review settings or add a compatible tool. Image compression controls encoder quality, so a particular byte size or a smaller file is not guaranteed. PDF extraction and merging copy pages. Document-level structures such as bookmarks may be lost.

Workflows support up to six steps, 24 files, 60 MiB of input and one million characters of text. Individual images are limited to 8,192 pixels per side and 32 megapixels when rendered. PDFs must be unencrypted and are limited to 2,000 pages. New runs start from the original input.

## Use TypeSafe Jev

The local parser is the default and needs no account or network. To enable live classification, obtain a key in the [TypeSafe console](https://console.typesafe.ai), copy `.env.example` to `.env.local`, and set `TYPESAFE_API_KEY`. Restart the server, open **Local mode** in the workspace, and check **Use TypeSafe Jev**. The toggle applies to the current page session.

The server uses the official TypeSafe JavaScript SDK and its Choice primitive to classify each clause against the tool registry in a single request. MorphKit derives settings locally from the command text, validates the steps and checks that the output of each step fits the next. Unsupported or uncertain decisions, missing credentials, timeouts and service errors fall back to the local parser. The server applies an in-process request limit. Put a publicly reachable Jev-enabled instance behind access controls and an appropriate shared rate limiter before exposing your API quota. [TypeSafe quick start](https://docs.typesafe.ai/introduction/quickstart), [Choice reference](https://docs.typesafe.ai/primitives/choice).

Typing uses the local parser even when Jev is enabled. Press Enter or choose **Ask Jev** to send the current command for classification. Keep sensitive contents in the tool input area. Files, tool input text and results stay in the browser. The server reads the key from its environment. The production service worker caches the app shell and static assets, and skips classification requests. The workflow runner uses a browser worker where the browser supports worker canvas and image decoding, with a page fallback.

## Verify

~~~sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

Set `MORPHKIT_BROWSER_PATH` to use an installed Chromium executable. Set `MORPHKIT_TEST_PORT` if port 7312 is already in use. The Jev tests exercise the official SDK against a mock transport so they run without a key. The browser suite runs against the production build.

## Licensing and credits

MorphKit uses the MIT license and has its own interface and implementations. ShapeShift inspired the intent-driven interface. Its repository is MIT-licensed. JellyKit inspired browser-local processing. Its public site and creator links did not provide a verifiable source license as of December 6, 2026, so the project contains no JellyKit code or assets. [ShapeShift license](https://raw.githubusercontent.com/anishfn/shapeshift/main/LICENSE), [JellyKit](https://jellykit.site/), [JellyKit author](https://www.abhinavjha.site/).

The official TypeSafe JavaScript SDK package is MIT-licensed. Jev is accessed as a hosted service. Third-party package and font notices ship in their respective packages. [SDK license](https://github.com/typesafe-ai/typesafe-sdk-js/blob/main/LICENSE), [npm package](https://www.npmjs.com/package/@typesafe-ai/sdk).
