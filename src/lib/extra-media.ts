import { requireFiles, type RunTool } from "../tools/types";

export const run: RunTool = async (step, data) => {
  const id: string = step.tool;
  const files = requireFiles(data);
  if (id === "videoInfo" || id === "audioInfo") {
    const reports = [];
    for (const file of files) {
      const media = document.createElement(id === "videoInfo" ? "video" : "audio");
      const url = URL.createObjectURL(file);
      try {
        const signal = AbortSignal.timeout(8_000);
        await new Promise<void>((resolve, reject) => {
          media.onloadedmetadata = () => resolve();
          media.onerror = () => reject(new Error("The browser could not read this file’s media metadata."));
          signal.addEventListener("abort", () => reject(new Error("Reading the file’s metadata timed out.")), { once: true });
          media.preload = "metadata";
          media.src = url;
        });
        const dimensions = media instanceof HTMLVideoElement ? "\nDimensions: " + media.videoWidth + " × " + media.videoHeight : "";
        reports.push(file.name + "\nDuration: " + media.duration.toFixed(2) + " s" + dimensions +
          "\nSize: " + file.size + " bytes\nType: " + (file.type || "Unknown"));
      } finally { media.removeAttribute("src"); media.load(); URL.revokeObjectURL(url); }
    }
    return { kind: "text", text: reports.join("\n\n") };
  }
  const { processVideo, joinMedia } = await import(/* webpackChunkName: "heavy-media" */ "./media-tools");
  if (id === "videoConcat" || id === "audioMerge") {
    return { kind: id === "audioMerge" ? "audio" : "video", files: await joinMedia(files, id === "audioMerge") };
  }
  const result = await processVideo(step, files);
  return { kind: ["videoThumbnail", "videoFrames", "audioWaveform"].includes(id) ? "images" :
    id.startsWith("audio") ? "audio" : "video", files: result };
};
