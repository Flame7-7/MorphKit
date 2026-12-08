import { fileStem } from "./image-tools";
import type { Step } from "./workflow";

const mime = {
  mp4: "video/mp4", webm: "video/webm", gif: "image/gif", mp3: "audio/mpeg", wav: "audio/wav",
  png: "image/png",
} as const;
type Format = keyof typeof mime;
const mp4 = ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart"];
const evenScale = ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2"];

function settings(step: Step): { extension: Format; before: string[]; after: string[] } {
  const id: string = step.tool;
  const options = step.options;
  const wav = ["-vn", "-c:a", "pcm_s16le"];
  const speed = Number(options.speed ?? 100) / 100;
  const filter = (value: string) => ["-vf", value];
  const audio = (value: string) => ["-af", value];
  const video = (after: string[], before: string[] = []) => ({ extension: "mp4" as const, before, after: [...mp4, ...after] });
  const sound = (after: string[], before: string[] = []) => ({ extension: "wav" as const, before, after: [...wav, ...after] });
  switch (id) {
    case "videoMute": return video([...evenScale, "-an"]);
    case "videoSpeed": return video([...filter("setpts=PTS/" + speed + ",scale=trunc(iw/2)*2:trunc(ih/2)*2"), ...audio("atempo=" + speed)]);
    case "videoReverse": return video([...filter("reverse,scale=trunc(iw/2)*2:trunc(ih/2)*2"), ...audio("areverse")], ["-t", "30"]);
    case "videoLoop": return video(evenScale, ["-stream_loop", String(Number(options.copies) - 1)]);
    case "videoRotate": {
      const rotation = options.rotation === "180" ? "hflip,vflip" : options.rotation === "270" ? "transpose=cclock" : "transpose=clock";
      return video(filter(rotation + ",scale=trunc(iw/2)*2:trunc(ih/2)*2"));
    }
    case "videoCrop": {
      const ratio = Number(options.percent) / 100;
      return video(filter("crop=max(2\\,trunc(iw*" + ratio + "/2)*2):max(2\\,trunc(ih*" + ratio + "/2)*2)"));
    }
    case "videoResize": return video(filter("scale=" + Math.max(2, Math.floor(Number(options.width) / 2) * 2) + ":-2"));
    case "gifOptimize":
      return { extension: "gif", before: [], after: ["-an", "-filter_complex",
        "fps=" + options.fps + ",scale=min(iw\\," + options.width + "):-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse", "-loop", "0"] };
    case "videoThumbnail": return { extension: "png", before: ["-ss", String(options.seconds)], after: ["-an", "-frames:v", "1"] };
    case "videoFrames": return { extension: "png", before: [], after: ["-an", "-vf", "fps=" + options.fps + ",scale=min(iw\\,960):-1", "-frames:v", String(options.count)] };
    case "audioConvert": return options.format === "mp3" ? { extension: "mp3", before: [], after: ["-vn", "-c:a", "libmp3lame", "-q:a", "3"] } : sound([]);
    case "audioTrim": {
      const duration = Number(options.end) - Number(options.start);
      if (duration <= 0) throw new Error("Set an end time after the start time.");
      return sound(["-t", String(duration)], ["-ss", String(options.start)]);
    }
    case "audioSpeed": return sound(audio("atempo=" + speed));
    case "audioNormalize": return sound(audio("loudnorm=I=" + options.target + ":TP=-1.5:LRA=11"));
    case "audioVolume": return sound(audio("volume=" + options.percent + "/100"));
    case "audioFade": {
      const fade = "afade=t=in:d=" + options.seconds;
      return sound(audio(options.direction === "out" ? "areverse," + fade + ",areverse" : fade));
    }
    case "audioReverse": return sound(audio("areverse"), ["-t", "60"]);
    case "audioSilence": {
      const filter = "silenceremove=start_periods=1:start_duration=0.15:start_threshold=" + options.threshold + "dB";
      return sound(audio(filter + ",areverse," + filter + ",areverse"));
    }
    case "audioWaveform": return { extension: "png", before: [], after: ["-filter_complex",
      "showwavespic=s=1200x280:colors=0x356abc", "-frames:v", "1"] };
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

async function withEngine<T>(run: (engine: InstanceType<typeof import("@ffmpeg/ffmpeg").FFmpeg>, diagnostics: string[]) => Promise<T>) {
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
    return await run(engine, diagnostics);
  } finally {
    engine.terminate();
  }
}

export async function processVideo(step: Step, files: File[]) {
  const target = settings(step);
  const id: string = step.tool;
  if (id === "videoFrames" && files.length * Number(step.options.count) > 24) throw new Error("Export at most 24 frames per run.");
  return withEngine(async (engine, diagnostics) => {
    const result = [];
    for (const file of files) {
      diagnostics.length = 0;
      const input = "input.bin";
      const output = id === "videoFrames" ? "frame-%03d.png" : "output." + target.extension;
      await engine.writeFile(input, new Uint8Array(await file.arrayBuffer()));
      const status = await engine.exec(["-filter_threads", "1", "-filter_complex_threads", "1",
        ...target.before, "-threads", "1", "-i", input, ...target.after, "-threads", "1", output], 120_000);
      if (status !== 0) {
        const detail = diagnostics.filter((line) => !/^(?:Aborted|Conversion failed!|Exiting normally)/.test(line)).at(-1);
        throw new Error("FFmpeg could not process “" + file.name + "”." + (detail ? " " + detail : ""));
      }
      const outputs = id === "videoFrames" ? (await engine.listDir("/")).map((entry) => entry.name)
        .filter((name) => /^frame-\d+\.png$/.test(name)).sort() : [output];
      if (!outputs.length) throw new Error("No frames were produced.");
      for (const [index, name] of outputs.entries()) {
        const bytes = await engine.readFile(name);
        if (typeof bytes === "string" || !bytes.byteLength) throw new Error("The output file is empty.");
        result.push(new File([new Uint8Array(bytes)], fileStem(file.name) + (id === "videoFrames" ? "-frame-" + (index + 1) : "-morphkit") +
          "." + target.extension, { type: mime[target.extension] }));
        await engine.deleteFile(name);
      }
      await engine.deleteFile(input);
    }
    return result;
  });
}

export async function joinMedia(files: File[], audio: boolean) {
  if (files.length < 2) throw new Error("Choose at least two clips to join.");
  return withEngine(async (engine) => {
    const names: string[] = [];
    for (const [index, file] of files.entries()) {
      const name = "part" + index + ".bin";
      await engine.writeFile(name, new Uint8Array(await file.arrayBuffer()));
      names.push(name);
    }
    let args: string[];
    if (audio) {
      const inputs = names.flatMap((name) => ["-i", name]);
      const normalization = names.map((_, index) => "[" + index + ":a]aresample=44100,aformat=channel_layouts=stereo[a" + index + "]").join(";");
      const concatenate = names.map((_, index) => "[a" + index + "]").join("") + "concat=n=" + names.length + ":v=0:a=1";
      args = [...inputs, "-filter_complex", normalization + ";" + concatenate, "-vn", "-c:a", "pcm_s16le"];
    } else {
      await engine.writeFile("parts.txt", new TextEncoder().encode(names.map((name) => "file " + name).join("\n")));
      args = ["-f", "concat", "-safe", "1", "-i", "parts.txt", ...mp4, ...evenScale];
    }
    const extension = audio ? "wav" : "mp4";
    const output = "joined." + extension;
    const status = await engine.exec(["-filter_threads", "1", "-filter_complex_threads", "1", ...args, "-threads", "1", output], 120_000);
    if (status !== 0) throw new Error(audio ? "Couldn’t join these audio clips." : "Use clips with matching streams and codecs.");
    const bytes = await engine.readFile(output);
    if (typeof bytes === "string" || !bytes.byteLength) throw new Error("The joined file is empty.");
    return [new File([new Uint8Array(bytes)], output, { type: mime[extension] })];
  });
}
