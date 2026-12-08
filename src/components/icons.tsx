import {
  Archive, ArrowDownAZ, Binary, Braces, CaseLower, CaseUpper, Contrast, FileImage, Files,
  Fingerprint, Image, ListFilter, ListOrdered, Maximize, QrCode, RotateCw, Scissors, Shrink,
  FileText, CodeXml, Type, FolderClosed, LayoutGrid, Workflow, Crop, Scan, ScanFace, ScanText, Video, AudioLines, type LucideIcon,
  FlipHorizontal2, Palette, SlidersHorizontal, Grid2X2, Circle, Stamp, ArrowDownUp, AlignLeft, Link2, Table2,
} from "lucide-react";
import type { Category } from "@/lib/tools";

const icons: Record<string, LucideIcon> = {
  Archive, ArrowDownAZ, Binary, Braces, CaseLower, CaseUpper, Contrast, FileImage, Files,
  Fingerprint, Image, ListFilter, ListOrdered, Maximize, QrCode, RotateCw, Scissors, Shrink, Workflow, Crop, Scan, ScanFace, ScanText, Video, AudioLines,
  FlipHorizontal2, Palette, SlidersHorizontal, Grid2X2, Circle, Stamp, ArrowDownUp, AlignLeft, Link2, Table2,
};

export const categoryIcons: Record<Category | "All tools", LucideIcon> = {
  "All tools": LayoutGrid, Images: Image, PDF: FileText, Text: Type, Developer: CodeXml, Files: FolderClosed, Media: Video,
  "Ciphers & Encodings": Binary, "Numbers & Calculators": ListOrdered, Color: Palette, Generators: QrCode, "Local AI": ScanText,
};

export function ToolIcon({ name, size = 20 }: { name?: string; size?: number }) {
  const Icon = (name && icons[name]) || LayoutGrid;
  return <Icon aria-hidden="true" size={size} strokeWidth={1.75} />;
}

export function Mark() {
  return <span className="mark" aria-hidden="true"><span /><span /><span /><span /></span>;
}
