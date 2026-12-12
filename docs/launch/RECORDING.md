# Record the MorphKit launch demo

## Studio video for X

Run `npm run demo:studio` from the repository root with the browser and FFmpeg prerequisites below. The script starts the production build on loopback port 7398, warms four real workflows and captures them in Chrome with external requests blocked. It holds final frames between cuts, checks that the downloaded ZIP has three images, and writes the landscape MP4 and SRT in `docs/launch/studio/`. The cursor, lower captions and end card are recording overlays. The AAC track is silent. Generate the poster with `ffmpeg -ss 10.7 -i docs/launch/studio/morphkit-studio-x.mp4 -frames:v 1 -q:v 2 docs/launch/studio/thumbnail.jpg`.

## Earlier launch cuts

From the repository root, run `npm run demo:record`. It builds MorphKit, starts `next start` on a free loopback port, records two landscape takes and one square take, and verifies the exports.

## Requirements

- Node.js 22.18 or later and dependencies installed with `npm ci`.
- Playwright Chromium installed with `npx playwright install chromium`, or a Chromium executable set with `MORPHKIT_BROWSER_PATH`.
- FFmpeg with libx264 and AAC, plus FFprobe. Put both programs on PATH or set `FFMPEG_PATH` and `FFPROBE_PATH`.
- Set `MORPHKIT_DEMO_SITE_URL` to the published MorphKit URL to add it to the end card.

Run `npm run demo:record -- --showcase --offline` for the 43-second landscape and square cuts in `docs/launch/showcase/`. The recorder types four commands into the app and holds on each result at normal speed.

Use `--slow --offline` for the single-workflow walkthroughs in `docs/launch/slow/`. Run without a cut flag for the original 30-second edit.

Pass `--dark` after `npm run demo:record --` for a dark-theme take. Pass `--offline` to disconnect Chromium from the network during the image workflow and show the browser's offline state on screen.

The recorder uses the bundled portrait and two generated one-page PDF fixtures. It warms the real sentence encoder and runs the real background remover off camera. Off-origin requests are blocked, and attempted off-origin HTTP requests observed by Playwright fail the take. The SVG cursor, captions, speed label, optional offline label and end card are recording elements. The workspace, pipeline timings, previews and downloads come from the production app. The square take uses its own viewport and workspace layout.

The image workflow runs in full. In the 30-second cut, only the background-removal wait is played at 4× when long enough to show the badge. The AAC track is silent in all edits.

Check `measurements.json` for dimensions, durations, actual receipt and repeat-take timing. See `ffmpeg-commands.txt` for the exact render and extraction commands, and inspect the extracted frames in `qa/` before publishing. Intermediate takes stay in `test-results/launch/`.
