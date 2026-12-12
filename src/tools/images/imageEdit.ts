import { defineTool } from "../types";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  id: "imageEdit", category: "Images", title: "Photo editor",
  description: "Crop, rotate, mirror and adjust photos together. Export the batch as PNG, JPEG or WebP.",
  aliases: ["Edit images", "Edit a photo", "Photo studio", "Edit my photos", "Image editor"],
  keywords: ["edit", "photo", "editor", "images"],
  context: /\b(?:photos?|images?|pictures?)\b/i,
  patterns: [/\bedit(?:or)?\b/i],
  input: "images", output: "images",
  fields: {
    aspect: { type: "select", label: "Crop", values: ["Original","1:1","4:5","3:2","16:9","9:16"], default: "Original" },
    rotation: { type: "select", label: "Rotate", values: ["0","90","180","270"], default: "0" },
    mirror: { type: "select", label: "Mirror", values: ["Off","Horizontal","Vertical"], default: "Off" },
    brightness: { type: "number", label: "Brightness", min: -100, max: 100, default: 0 },
    contrast: { type: "number", label: "Contrast", min: -100, max: 100, default: 0 },
    saturation: { type: "number", label: "Saturation", min: -100, max: 100, default: 0 },
    format: { type: "select", label: "Export", values: ["png","jpeg","webp"], default: "png" },
  },
  examples: [{ prompt: "Edit photos" }, { prompt: "Image editor" }, { prompt: "Edit a picture" }],
});
