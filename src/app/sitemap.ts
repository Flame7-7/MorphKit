import type { MetadataRoute } from "next";
import { toolIds } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.MORPHKIT_SITE_URL ?? "http://127.0.0.1:3000";
  return ["/", ...toolIds.map((id) => "/t/" + id)].map((path) => ({ url: new URL(path, origin).href }));
}
