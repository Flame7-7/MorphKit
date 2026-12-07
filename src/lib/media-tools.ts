import { fileStem } from "./image-tools";
import type { Step } from "./workflow";

const mime = {
  mp4: "video/mp4", webm: "video/webm", gif: "image/gif", mp3: "audio/mpeg", wav: "audio/wav",
} as const;
type Format = keyof typeof mime;
const mp4 = ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart"];
const evenScale = ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2"];

function settings(step: Step): { extension: Format; before: string[]; after: string[] } {
  switch (step.tool) {
    case "videoAudio":
      return step.options.format === "wav" ?
        { extension: "wav", before: [], after: ["-vn", "-c:a", "pcm_s16le"] } :
        { extension: "mp3", before: [], after: ["-vn", "-c:a", "libmp3lame", "-q:a", "3"] };
    case "videoCompress":
      return {
        extension: "mp4", before: [], after: [...mp4, "-crf", String(step.options.quality),
          "-vf", "scale=-2:trunc(min(ih\\," + step.options.height + ")/2)*2"],
      };
    case "videoTrim":
      return {
        extension: "mp4", before: ["-ss", String(step.options.start)],
        after: ["-t", String(Number(step.options.end) - Number(step.options.start)), ...mp4, ...evenScale],
      };
    case "videoConvert":
      if (step.options.format === "gif") {
        return {
          extension: "gif", before: [], after: ["-an", "-filter_complex",
            "fps=12,scale=min(iw\\,640):-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse", "-loop", "0"],
        };
      }
      if (step.options.format === "webm") {
        return { extension: "webm", before: [], after: ["-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "5", "-c:a", "libopus", ...evenScale] };
      }
      return { extension: "mp4", before: [], after: [...mp4, ...evenScale] };
    default:
      throw new Error("This operation cannot process video.");
  }
}

export async function processVideo(step: Step, files: File[]) {
  const target = settings(step);
  const directory = new URL("/runtime/ffmpeg/", location.origin);
  const entry = new URL("index.js", directory).href;
  const { FFmpeg } = await import(/* webpackIgnore: true */ entry) as typeof import("@ffmpeg/ffmpeg");
  const engine = new FFmpeg();
  const diagnostics: string[] = [];
  engine.on("log", ({ message }) => {
    if (message.trim()) diagnostics.push(message.trim());
    if (diagnostics.length > 8) diagnostics.shift();
  });
  try {
    await engine.load({
      coreURL: new URL("ffmpeg-core.js", directory).href,
      wasmURL: new URL("ffmpeg-core.wasm", directory).href,
    }, { signal: AbortSignal.timeout(60_000) });
    const result = [];
    for (const file of files) {
      diagnostics.length = 0;
      const input = "input.bin";
      const output = "output." + target.extension;
      await engine.writeFile(input, new Uint8Array(await file.arrayBuffer()));
      const status = await engine.exec(["-filter_threads", "1", "-filter_complex_threads", "1",
        ...target.before, "-threads", "1", "-i", input, ...target.after, "-threads", "1", output], 120_000);
      if (status !== 0) {
        const detail = diagnostics.filter((line) => !/^(?:Aborted|Conversion failed!|Exiting normally)/.test(line)).at(-1);
        throw new Error("FFmpeg could not process “" + file.name + "”." + (detail ? " " + detail : ""));
      }
      const bytes = await engine.readFile(output);
      if (typeof bytes === "string" || !bytes.byteLength) throw new Error("The output file is empty.");
      result.push(new File([new Uint8Array(bytes)], fileStem(file.name) + "-morphkit." + target.extension,
        { type: mime[target.extension] }));
      await engine.deleteFile(input);
      await engine.deleteFile(output);
    }
    return result;
  } finally {
    engine.terminate();
  }
}
