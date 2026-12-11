import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";

const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
const fps = 30;
const commands = [];

async function run(executable, args, input) {
  const localArgs = args.map((item) => isAbsolute(item) ? relative(process.cwd(), item).replaceAll("\\", "/") : item);
  const program = executable === ffmpeg ? "ffmpeg" : "ffprobe";
  commands.push([program, ...localArgs].map((item) => /[\s;,]/.test(item) ? JSON.stringify(item) : item).join(" "));
  const child = spawn(executable, args, { stdio: [input ? "pipe" : "ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => { stdout += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  const done = once(child, "close").then(([code]) => {
    if (code !== 0) throw new Error(executable + ": " + stderr);
  });
  if (input) {
    child.stdin.on("error", () => undefined);
    const write = async () => {
      for (const image of input) {
        if (!child.stdin.write(image)) await Promise.race([once(child.stdin, "drain"), done]);
      }
      child.stdin.end();
    };
    await Promise.all([done, write()]);
  } else await done;
  return stdout;
}

export async function encode(name, frames, clips, temp, square, meta) {
  const images = [];
  let index = 0;
  for (const { start, end, speed } of clips) {
    for (let time = start; time < end; time += 1000 * speed / fps) {
      while (frames[index + 1]?.time <= time) index++;
      images.push(frames[index].image);
    }
  }
  const width = square ? 1080 : 1920;
  const duration = images.length / fps;
  const filters = "scale=" + width + ":1080:flags=lanczos,setsar=1,fade=t=out:st=" + (duration - .34).toFixed(3) + ":d=0.34";
  await run(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y",
    "-f", "image2pipe", "-framerate", String(fps), "-vcodec", "mjpeg", "-i", "-",
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
    "-vf", filters, "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", resolve(temp, name + ".mp4"),
  ], images);
  meta.encodedDuration = duration;
}

function stamp(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const pad = (n) => String(n).padStart(2, "0");
  return pad(Math.floor(ms / 3600000)) + ":" + pad(Math.floor(ms / 60000) % 60) + ":" +
    pad(Math.floor(ms / 1000) % 60) + "," + String(ms % 1000).padStart(3, "0");
}

async function probe(path, width, { min, max }) {
  const details = JSON.parse(await run(ffprobe, ["-v", "error", "-show_streams", "-show_format", "-of", "json", path]));
  const video = details.streams.find((stream) => stream.codec_type === "video");
  const audio = details.streams.find((stream) => stream.codec_type === "audio");
  const bytes = Number(details.format.size);
  const duration = Number(details.format.duration);
  const file = await readFile(path);
  const fastStart = file.indexOf("moov") > 0 && file.indexOf("moov") < file.indexOf("mdat");
  if (video.width !== width || video.height !== 1080 || video.avg_frame_rate !== "30/1" ||
      video.codec_name !== "h264" || video.pix_fmt !== "yuv420p" || audio?.codec_name !== "aac" ||
      duration < min || duration > max || bytes >= 15_000_000 || !fastStart) {
    throw new Error("Launch spec validation failed for " + path + ": " + JSON.stringify({ video, audio, duration, bytes }));
  }
  return { width, height: video.height, fps: video.avg_frame_rate, video: video.codec_name, format: video.pix_fmt, audio: audio.codec_name, fastStart, bytes, duration };
}

export async function publish(output, temp, { wide, square, repeat, dark, site, extended, showcase }) {
  const widePath = resolve(temp, "wide.mp4");
  const squarePath = resolve(temp, "square.mp4");
  const duration = extended ? { min: 40, max: 45 } : { min: 28, max: 32 };
  const probes = { wide: await probe(widePath, 1920, duration), square: await probe(squarePath, 1080, duration) };
  let deviations;
  if (repeat) {
    probes.repeat = await probe(resolve(temp, "repeat.mp4"), 1920, duration);
    deviations = Object.fromEntries(["encodedDuration", "backgroundStart", "backgroundEnd", "resultFrame", "endCard"].map((key) => [key, Math.abs(wide[key] - repeat[key])]));
    if (Object.values(deviations).some((delta) => delta > 1)) throw new Error("Repeated take drift exceeded one second: " + JSON.stringify(deviations));
  }
  const prefix = ["-hide_banner", "-loglevel", "error", "-y"];
  let gifStats;
  if (!extended) {
    const gif = resolve(temp, "demo.gif");
    await run(ffmpeg, [...prefix, "-i", widePath,
      "-filter_complex", "[0:v]fps=12,scale=720:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
      "-loop", "0", gif]);
    const gifBytes = (await stat(gif)).size;
    const gifWidth = (await readFile(gif)).readUInt16LE(6);
    if (gifBytes >= 6_000_000 || gifWidth !== 720) throw new Error("GIF is outside spec: " + gifWidth + " px, " + gifBytes + " bytes.");
    await copyFile(gif, resolve(output, "demo.gif"));
    gifStats = { gifBytes, gifWidth };
  }
  const qa = resolve(output, "qa");
  await mkdir(qa, { recursive: true });
  async function frame(input, time, file) {
    await run(ffmpeg, [...prefix, "-ss", String(time), "-i", input, "-frames:v", "1", "-threads", "1", file]);
  }
  await frame(widePath, wide.resultFrame, resolve(output, "thumbnail.png"));
  const timestamps = showcase ? [1, 5, 10, 17, 24, 29, 32, 37, 41] : extended
    ? [1, 8, 14, 20, 27, 35, 41] : [1, 8, 14, 20, 25, 29];
  for (const time of timestamps) {
    const name = String(time).padStart(2, "0") + "s.png";
    await frame(widePath, time, resolve(qa, name));
    await frame(squarePath, time, resolve(qa, "square-" + name));
  }
  await copyFile(widePath, resolve(output, extended ? "demo.mp4" : "demo-30s.mp4"));
  await copyFile(squarePath, resolve(output, "demo-square.mp4"));
  const cues = wide.captions.filter(({ text }) => text);
  const srt = cues.map(({ text, time }, i) => {
    const end = cues[i + 1]?.time ?? wide.endCard;
    return (i + 1) + "\n" + stamp(time) + " --> " + stamp(end) + "\n" + text + "\n";
  }).join("\n");
  await writeFile(resolve(output, "captions.srt"), srt);
  await writeFile(resolve(output, "measurements.json"), JSON.stringify({
    theme: dark ? "dark" : "light", site: site || null, probes, ...gifStats, repeatDeviationSeconds: deviations,
    takes: { wide, square, repeat },
  }, null, 2) + "\n");
  await writeFile(resolve(output, "ffmpeg-commands.txt"), commands.join("\n") + "\n");
}
