# Launch demo verification

## Four-command showcase

The landscape and square cuts each run for 43.14 seconds. They show the photo-to-ZIP workflow followed by `5 km to miles`, `uuid`, and `format json`. The opening command takes 6.7 seconds to type, down from 13.3 in the single-workflow cut. In the landscape edit, the three shorter commands start around 27, 31, and 35 seconds. The image pipeline runs offline at normal playback speed and produces the same 170.9 KB ZIP. I viewed nine extracted frames from each cut and checked the landscape conversion and UUID results at 29.8 and 33 seconds. [Measurements](showcase/measurements.json) · [Extracted frames](showcase/qa/) · [FFmpeg and FFprobe commands](showcase/ffmpeg-commands.txt)

## Slower walkthrough

The landscape walkthrough runs for 43.54 s at 1920 × 1080. The square cut runs for 43.95 s at 1080 × 1080. FFprobe verified 30 fps, H.264, yuv420p, silent AAC and fast start. Live typing takes about 13.3 seconds in each cut. Both takes show the offline workflow at normal speed and matched the original 170.9 KB ZIP result. I extracted and viewed frames from both cuts, checking the typed sentence, attachment, offline badge, result and end card. [Slow-cut frames](slow/qa/) · [Measurements](slow/measurements.json) · [FFmpeg and FFprobe commands](slow/ffmpeg-commands.txt)

## Original launch cut

Both cuts were recorded from MorphKit served by `next start` after a production build. Playwright warmed the bundled sentence encoder and MODNet using the real app. The image workflow then ran with Chromium offline, including the comparison and ZIP creation. The montage used real app outputs from the unit converter, UUID generator, JSON formatter, and PDF merger.

The image receipt displayed **PNG → ZIP · 170.9 KB · -75%**. The source PNG was 686,230 bytes. The downloaded ZIP was 170,855 bytes and contained `portrait-cutout.webp`. The app's PDF output opened with two pages.

## Media checks

| Output | Resolution | Duration | Size |
| --- | --- | ---: | ---: |
| Landscape | 1920 × 1080 | 30.378 s | 799,590 bytes |
| Square | 1080 × 1080 | 30.442 s | 747,999 bytes |
| README GIF | 720 px wide | | 532,246 bytes |

Both MP4s passed FFprobe checks for 30 fps, H.264, yuv420p and AAC. Both files have the MP4 index before the media data for fast start. The AAC track is silent. The two landscape takes, recorded in separate Chromium contexts, differed by at most 0.414 s at the measured checkpoints. Playwright observed zero off-origin HTTP requests in all three takes.

The landscape take began background removal at 10.40 s, reached the comparison around 14 s, started the montage at 21.51 s, and reached the end card at 27.10 s. The app reported 10.03 s for background removal. Its wait is the only segment sampled at 4×, with the badge visible. The other scenes use normal playback and cuts.

## Visual review

I extracted and viewed frames at 1, 8, 14, 20, 25 and 29 seconds from each export. I checked command wrapping, caption readability, cursor placement, the attachment thumbnail, and the end card. The sampled frames show the workspace without browser chrome or development overlays. At 20 s, both cuts show the final size and percentage with the before/after divider over the portrait. I also viewed the speed and offline badges at 12 s in both cuts. The square badges sit in the header above the command, clear of its text. The formatted JSON uses the app's scrollable output pane, and the complete value was checked separately in the recorder. [Extracted frames](qa/)

## How to verify the files

- [Machine-readable measurements](measurements.json) record the media properties, workflow timings and repeat-take deviations.
- [FFmpeg and FFprobe commands](ffmpeg-commands.txt) list the actual options. The recorder feeds JPEG frames into the three encoder commands through standard input. The command list uses repository-relative paths and binary names.
- [Recording instructions](RECORDING.md) describe how to repeat the capture.

## Project checks

- `npm run typecheck` passed.
- `npm test` passed all 499 unit tests.
- `npm run build` passed.
- `npm run check:bundle` passed, with 140,113 bytes of initial gzipped home JavaScript against a 150,000-byte budget.
- `npm run test:e2e` passed all 42 Playwright tests using Chrome.

## Release notes

The end card uses the GitHub repository URL. A public production URL could not be verified, and the repository currently requires GitHub access. Set `MORPHKIT_DEMO_SITE_URL` to include a public deploy URL when re-recording. The delivered cuts use light mode. Dark-mode capture is available as a flag and was outside this visual review.
