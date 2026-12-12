"use client";

import { categories, toolDetails, toolIds } from "@/lib/tools";
import { legacyImageFormat } from "@/lib/image-convert-aliases";
import { useConnection } from "./home-discovery";

const icons = {
  Images: "M3 3h18v18H3zM3 16l6-6 6 6 3-3 3 3M16 7h.1",
  PDF: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4",
  Text: "M4 8V4h16v4M12 4v16m-4 0h8",
  Developer: "m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
  Calculators: "M3 7h7M6.5 3.5v7M15 7h6M4 15l5 5m0-5-5 5m11-4h6m-6 4h6",
  Media: "M3 4h18v16H3zM10 8l6 4-6 4z",
  Generators: "M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10ZM19 2v5m-2.5-2.5h5",
  AI: "M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4",
  Files: "M2 5h8l2 3h10v12H2zM2 11h20",
  Color: "M12 3Q4 12 5 15a7 7 0 0 0 14 0Q20 12 12 3ZM9 15q0 2 3 3",
  Encodings: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  Everything: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
};
const groups = [
  ["Images", "Images", ["Resize images", "Remove background", "Crop images to a square"]],
  ["PDF", "PDF", ["Merge PDFs", "Compress PDF", "Extract PDF text"]],
  ["Text", "Text", ["Count words", "Lowercase text", "Sort lines"]],
  ["Developer", "Developer", ["Format JSON", "CSV to JSON", "YAML to JSON"]],
  ["Calculators", "Numbers & Calculators", ["5 km to miles", "15% of 120", "45 + 16"]],
  ["Media", "Media", ["Convert video to WebM", "Trim audio", "Make a GIF from video"]],
  ["Generators", "Generators", ["UUID", "Generate password", "Generate random number"]],
  ["AI", "Local AI", ["Summarize text", "Fix grammar", "Translate to Spanish"]],
  ["Files", "Files", ["Create ZIP", "Unzip files", "Batch rename files"]],
  ["Color", "Color", ["Random HEX color", "Palette from image", "Color contrast ratio"]],
  ["Encodings", "Ciphers & Encodings", ["Text to binary", "Hex to text", "Decode Morse code"]],
  ["Everything", "All tools", ["Generate QR code", "Hash files", "Count words"]],
] as const;

const available = toolIds.filter((id) => !legacyImageFormat(id));
const counts = Object.fromEntries(categories.map((category) =>
  [category, available.filter((id) => toolDetails(id).category === category).length]));

export function DiscoverySections({ open, stars }: { open: (command: string, category?: boolean) => void; stars?: number }) {
  const online = useConnection();
  return <>
    <section aria-labelledby="toolbox-heading">
      <h2 id="toolbox-heading">Explore the toolbox</h2>
      <div className="discovery-grid">
        {groups.map(([title, category, commands]) => <article key={category} className="category-cell">
          <h3><a aria-label={"Browse " + title} href={"?category=" + encodeURIComponent(category)} onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault(); open(category, true);
          }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={icons[title]} />
            </svg>{title}<small>{category === "All tools" ? available.length : counts[category]} tools</small>
            <span aria-hidden="true">↗</span>
          </a></h3>
          <div className="example-chips">{commands.map((command) =>
            <button type="button" key={command} onClick={() => open(command)}>{command}</button>)}</div>
        </article>)}
      </div>
    </section>
    <section aria-labelledby="how-heading">
      <h2 id="how-heading">How it works</h2>
      <ol className="discovery-strip">
        {["Type", "It becomes the tool", "Download"].map((step, index) => <li key={step}>
          <div className="category-preview" data-effect={index} aria-hidden="true"><i /><i /><i /></div><h3>{step}</h3>
        </li>)}
      </ol>
    </section>
    <section aria-labelledby="why-heading">
      <h2 id="why-heading">Why it’s different</h2>
      <ul className="discovery-strip">
        <li><h3>On-device</h3><p>Disconnect to test it.</p>
          <p role="status">{online === undefined ? "Checking connection" : online ? "Browser online" : "Browser offline"}</p></li>
        <li><h3>{available.length} tools</h3><p>Counted from the current tool library.</p></li>
        <li><h3>Open source</h3>{stars !== undefined && <p>{stars.toLocaleString("en")} GitHub stars</p>}
          <a href="https://github.com/Flame7-7/MorphKit">Read the source on GitHub</a></li>
      </ul>
    </section>
  </>;
}
