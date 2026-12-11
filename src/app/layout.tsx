import type { Metadata } from "next";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.MORPHKIT_SITE_URL ?? "http://127.0.0.1:3000"),
  title: "MorphKit — Browser toolbox",
  description: "Run image, PDF, text, media, and developer tools entirely in your browser.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
