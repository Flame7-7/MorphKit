import { BlendMode, degrees, LineCapStyle, PDFDocument, rgb, StandardFonts } from "pdf-lib";

export type Point = { x: number; y: number };
export type Annotation = { page: number; color: string; size: number } & (
  | { kind: "Text"; at: Point; text: string }
  | { kind: "Highlight"; from: Point; to: Point }
  | { kind: "Draw"; points: Point[] }
);

// Points are in the original PDF coordinate system, including crop offsets.
export async function saveAnnotations(file: File, marks: Annotation[]) {
  const pdf = await PDFDocument.load(await file.arrayBuffer());
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const mark of marks) {
    const page = pdf.getPage(mark.page - 1);
    const channel = (i: number) => parseInt(mark.color.slice(i, i + 2), 16) / 255;
    const color = rgb(channel(1), channel(3), channel(5));
    if (mark.kind === "Text") {
      try { font.encodeText(mark.text); }
      catch { throw new Error("This font supports Western European text. Undo the unsupported text or use Draw."); }
      page.drawText(mark.text, { ...mark.at, font, size: mark.size, color, rotate: degrees(page.getRotation().angle) });
    } else if (mark.kind === "Highlight") {
      const { from, to } = mark;
      page.drawRectangle({ x: Math.min(from.x, to.x), y: Math.min(from.y, to.y),
        width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y), color, opacity: .4, blendMode: BlendMode.Multiply });
    } else {
      for (let i = 1; i < mark.points.length; i++) {
        page.drawLine({ start: mark.points[i - 1], end: mark.points[i], thickness: mark.size, color, lineCap: LineCapStyle.Round });
      }
    }
  }
  const bytes = await pdf.save();
  return new File([new Uint8Array(bytes)], file.name.replace(/\.pdf$/i, "") + "-edited.pdf", { type: "application/pdf" });
}
