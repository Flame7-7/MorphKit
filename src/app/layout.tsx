import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { restoreTheme } from "@/lib/theme";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "./globals.css";
import "./discovery.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.MORPHKIT_SITE_URL ?? "http://127.0.0.1:3000"),
  manifest: "/manifest.webmanifest",
  title: "MorphKit — Browser toolbox",
  description: "Run image, PDF, text, media, and developer tools entirely in your browser.",
  openGraph: { type: "website", images: [{ url: "/og/home", width: 1200, height: 630, alt: "MorphKit command bar" }] },
  twitter: { card: "summary_large_image", images: ["/og/home"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: restoreTheme }} /></head><body>{children}<Analytics /></body></html>;
}
