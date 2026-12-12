import { checkSources, checkTimeline, dimensions, renderArgs, timelineDuration, type Cut, type MediaSource } from "./media-timeline";

type Engine = InstanceType<typeof import("@ffmpeg/ffmpeg").FFmpeg>;

async function containsAudio(engine: Engine, source: string) {
  const output = source + ".txt";
  // The bundled FFprobe can return -1 even on success. Its JSON report is authoritative.
  await engine.ffprobe(["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_type",
    "-of", "json", source, "-o", output], 15000);
  const contents: unknown = JSON.parse(String(await engine.readFile(output, "utf8")));
  if (!contents || typeof contents !== "object" || !("streams" in contents) || !Array.isArray(contents.streams))
    throw new Error("Could not inspect sound on the video. Try an MP4 or WebM file.");
  return contents.streams.length > 0;
}

async function captionImage(text: string, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable.");
  const lines: string[] = [];
  let font = Math.max(6, Math.round(Math.min(height / 14, width / 16)));
  for (; font >= 4; font--) {
    ctx.font = "500 " + font + "px Inter, sans-serif";
    lines.length = 0;
    let line = "";
    for (const word of text.trim().split(/\s+/)) {
      if (ctx.measureText(line + " " + word).width > width * .9 && line) {
        lines.push(line);
        line = "";
      }
      line += (line ? " " : "") + word;
    }
    lines.push(line);
    if (lines.every(l => ctx.measureText(l).width <= width * .9) && (lines.length * 1.3 + .5) * font <= height * .55) break;
  }
  if (font < 4) throw new Error("Shorten the subtitle to fit this video.");
  const lineHeight = font * 1.3;
  canvas.height = Math.ceil(lines.length * lineHeight + font * .5);
  ctx.font = "500 " + font + "px Inter, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const [i, line] of lines.entries()) {
    const box = ctx.measureText(line).width + font;
    const y = i * lineHeight + font * .25;
    ctx.fillStyle = "rgba(0,0,0,.8)";
    ctx.fillRect((width - box) / 2, y, box, lineHeight);
    ctx.fillStyle = "white";
    ctx.fillText(line, width / 2, y + lineHeight / 2);
  }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
  if (!blob) throw new Error("Could not render subtitles.");
  return new Uint8Array(await blob.arrayBuffer());
}

export async function renderTimeline(
  sources: MediaSource[], cuts: Cut[], separate: boolean, signal: AbortSignal, status: (text: string) => void,
): Promise<File[]> {
  const video = checkSources(sources.map(s => s.file));
  checkTimeline(sources, cuts);
  signal.throwIfAborted();
  status("Opening local media engine…");
  const directory = new URL("/runtime/ffmpeg/", location.origin);
  const entry = new URL("index.js", directory).href;
  const { FFmpeg } = await import(/* webpackIgnore: true */ entry) as typeof import("@ffmpeg/ffmpeg");
  signal.throwIfAborted();
  const engine = new FFmpeg();
  const cancel = () => engine.terminate();
  signal.addEventListener("abort", cancel, { once: true });
  let diagnostic = "";
  engine.on("log", ({message}) => {
    if (/error|invalid|failed|not found|no such/i.test(message) && !/^Conversion failed/.test(message)) {
      diagnostic = message.slice(0, 180);
    }
  });
  try {
    await engine.load({
      coreURL: new URL("ffmpeg-core.js", directory).href, wasmURL: new URL("ffmpeg-core.wasm", directory).href,
    }, { signal: AbortSignal.timeout(60000) });
    const audio: boolean[] = [];
    for (const index of new Set(cuts.map(c => c.source))) {
      signal.throwIfAborted();
      const name = "source" + index + ".bin";
      await engine.writeFile(name, new Uint8Array(await sources[index].file.arrayBuffer()));
      audio[index] = !video || await containsAudio(engine, name);
    }
    const groups = separate ? cuts.map(c => [c]) : [cuts];
    const files: File[] = [];
    for (const [index, group] of groups.entries()) {
      signal.throwIfAborted();
      const size = video ? dimensions(sources[group[0].source]) : undefined;
      if (size) {
        for (const [i, cut] of group.entries()) {
          if (cut.subtitle.trim()) {
            const overlay = await captionImage(cut.subtitle, size.width, size.height);
            await engine.writeFile("caption" + i + ".png", overlay);
          }
        }
      }
      const args = renderArgs(group, audio, size);
      const duration = timelineDuration(group);
      const message = "Rendering " + (index + 1) + " of " + groups.length;
      status(message);
      const progress = ({ time }: { time: number }) => {
        if (time >= 0) status(message + " · " + Math.min(99, Math.floor(time / 10000 / duration)) + "%");
      };
      engine.on("progress", progress);
      diagnostic = "";
      const code = await engine.exec(args, 240000);
      engine.off("progress", progress);
      if (code !== 0) throw new Error("Could not render this cut. Try a shorter selection. " + diagnostic);
      const output = args[args.length - 1];
      const bytes = await engine.readFile(output);
      if (typeof bytes === "string" || !bytes.byteLength) throw new Error("The export was empty.");
      const name = separate ? "clip-" + (index + 1) : "timeline";
      files.push(new File([new Uint8Array(bytes)], name + (video ? ".mp4" : ".wav"), { type: video ? "video/mp4" : "audio/wav" }));
      await engine.deleteFile(output);
    }
    signal.throwIfAborted();
    return files;
  } finally {
    signal.removeEventListener("abort", cancel);
    engine.terminate();
  }
}
