export type MediaSource = { file: File; duration: number; width: number; height: number; url: string };
export type Cut = {
  source: number;
  start: number;
  end: number;
  speed: number;
  denoise: boolean;
  normalize: boolean;
  fadeIn: number;
  fadeOut: number;
  subtitle: string;
};

export const minCut = .05;
export const maxCuts = 12;
export const maxDuration = 600;
export const initialCut = (source: number, end: number): Cut => ({
  source, start: 0, end, speed: 1, denoise: false, normalize: false, fadeIn: 0, fadeOut: 0, subtitle: "",
});
export const outputDuration = (cut: Cut) => (cut.end - cut.start) / cut.speed;
export const timelineDuration = (cuts: Cut[]) => cuts.reduce((sum, cut) => sum + outputDuration(cut), 0);
export const time = (seconds: number) => Number(seconds.toFixed(3));
export function clock(seconds: number) {
  const centiseconds = Math.round(seconds * 100);
  return Math.floor(centiseconds / 6000) + ":" + (centiseconds % 6000 / 100).toFixed(2).padStart(5, "0");
}

export function updateCut(cut: Cut, patch: Partial<Cut>): Cut {
  const next = { ...cut, ...patch };
  const limit = Math.floor(outputDuration(next) * 50) / 100;
  return { ...next, fadeIn: Math.min(limit, next.fadeIn), fadeOut: Math.min(limit, next.fadeOut) };
}

export function splitCut(cut: Cut, position: number): [Cut, Cut] {
  if (position < cut.start + minCut || position > cut.end - minCut) {
    throw new Error("Split at least 0.05 s from either edge.");
  }
  return [updateCut(cut, { end: position, fadeOut: 0 }), updateCut(cut, { start: position, fadeIn: 0 })];
}

export function checkSources(files: File[]) {
  if (!files.length || files.length > 4 || files.reduce((n, f) => n + f.size, 0) > 48 * 1024 * 1024) {
    throw new Error("Choose up to four audio or video files, 48 MiB total.");
  }
  const video = files.every(f => f.type.startsWith("video/") || !f.type && /\.(webm|mp4|mov|m4v|mkv|avi)$/i.test(f.name));
  if (!video && !files.every(f => f.type.startsWith("audio/") || !f.type && /\.(mp3|wav|ogg|m4a|opus|flac)$/i.test(f.name))) {
    throw new Error("Choose only video clips or only audio clips for one timeline.");
  }
  return video;
}

export function checkTimeline(sources: MediaSource[], cuts: Cut[]) {
  if (!cuts.length || cuts.length > maxCuts) throw new Error("Use between 1 and 12 clips on the timeline.");
  for (const cut of cuts) {
    const source = sources[cut.source];
    if (!source || ![cut.start, cut.end, cut.speed, cut.fadeIn, cut.fadeOut, source.duration].every(Number.isFinite) ||
      cut.start < 0 || cut.end > source.duration || cut.end - cut.start < minCut - 1e-6 ||
      cut.speed < .5 || cut.speed > 2 || Math.min(cut.fadeIn, cut.fadeOut) < 0 ||
      cut.fadeIn + cut.fadeOut > outputDuration(cut) + 1e-6 || cut.subtitle.length > 180) {
      throw new Error("Check clip boundaries, speed and fade times.");
    }
  }
  if (timelineDuration(cuts) > maxDuration) throw new Error("Trim the timeline to ten minutes or less before exporting.");
}

export function dimensions(source: Pick<MediaSource, "width" | "height">) {
  const scale = Math.min(1, 1280 / Math.max(source.width, source.height));
  const even = (n: number) => Math.max(2, Math.round(n * scale / 2) * 2);
  return { width: even(source.width), height: even(source.height) };
}

// One source input per cut allows independent seeks for repeated and reordered clips.
// Caption text is rasterized separately, never interpolated into FFmpeg syntax.
export function renderArgs(cuts: Cut[], hasAudio: boolean[], size?: { width: number; height: number }) {
  const args = ["-filter_threads", "1", "-filter_complex_threads", "1"];
  for (const cut of cuts) {
    args.push("-ss", String(time(cut.start)), "-t", String(time(cut.end - cut.start)), "-threads", "1",
      "-i", "source" + cut.source + ".bin");
  }
  const filters: string[] = [];
  const tracks: string[] = [];
  let input = cuts.length;
  const audio = !size || cuts.some(c => hasAudio[c.source]);
  for (const [i, cut] of cuts.entries()) {
    const duration = time(outputDuration(cut));
    if (size) {
      const { width, height } = size;
      const video = "[" + i + ":v:0]setpts=(PTS-STARTPTS)/" + cut.speed +
        ",fps=30,scale=" + width + ":" + height + ":force_original_aspect_ratio=decrease," +
        "pad=" + width + ":" + height + ":(ow-iw)/2:(oh-ih)/2:black,setsar=1,format=yuv420p";
      if (cut.subtitle.trim()) {
        args.push("-i", "caption" + i + ".png");
        filters.push(video + "[base" + i + "]", "[base" + i + "][" + input++ + ":v:0]overlay=(W-w)/2:H-h-H*0.05[v" + i + "]");
      } else {
        filters.push(video + "[v" + i + "]");
      }
      tracks.push("[v" + i + "]");
    }
    if (audio) {
      const chain = hasAudio[cut.source] ? [
        "[" + i + ":a:0]asetpts=PTS-STARTPTS",
        ...(cut.speed !== 1 ? ["atempo=" + cut.speed] : []),
        ...(cut.denoise ? ["afftdn=nr=12:nf=-35"] : []),
        ...(cut.normalize ? ["loudnorm=I=-16:TP=-1.5:LRA=11"] : []),
        "aresample=44100", "aformat=sample_fmts=fltp:channel_layouts=stereo", "apad",
      ] : ["anullsrc=r=44100:cl=stereo"];
      chain.push("atrim=duration=" + duration, "asetpts=PTS-STARTPTS");
      if (cut.fadeIn) chain.push("afade=t=in:d=" + cut.fadeIn);
      if (cut.fadeOut) chain.push("afade=t=out:st=" + time(duration - cut.fadeOut) + ":d=" + cut.fadeOut);
      filters.push(chain.join(",") + "[a" + i + "]");
      tracks.push("[a" + i + "]");
    }
  }
  filters.push(tracks.join("") + "concat=n=" + cuts.length + ":v=" + Number(!!size) + ":a=" + Number(audio) +
    (size ? "[video]" : "") + (audio ? "[audio]" : ""));
  args.push("-filter_complex", filters.join(";"));
  if (size) args.push("-map", "[video]", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "22",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart");
  if (audio) args.push("-map", "[audio]", "-c:a", size ? "aac" : "pcm_s16le");
  args.push("-threads", "1", "edit." + (size ? "mp4" : "wav"));
  return args;
}
