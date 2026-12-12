import { ImageResponse } from "next/og";
import { toolDetails, toolIds, type ToolId } from "@/lib/tools";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ["home", ...toolIds].map((toolId) => ({ toolId }));
}

function previewText(value: string, fallback: string) {
  return value.normalize("NFKD").replace(/[^\x20-\x7e]+/g, " ").trim() || fallback;
}

export async function GET(_request: Request, { params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = await params;
  const tool = toolIds.includes(toolId as ToolId) ? toolDetails(toolId as ToolId) : undefined;
  if (!tool && toolId !== "home") return new Response(null, { status: 404 });
  const example = tool?.examples.find(({ expect }) => expect !== undefined) ?? tool?.examples[0];
  const title = previewText(tool?.title ?? "Your files, in one sentence.", "MorphKit tool");
  const prompt = previewText(example?.prompt ?? tool?.title ?? "5 km to miles", title);
  const sample = previewText(example?.expect ?? (tool ? tool.description : "3.1069 miles"), tool?.description ? previewText(tool.description, title) : title);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%",
      padding: 72, background: "#f3f5eb", color: "#1c2a21", gap: 24 }}>
      <div style={{ display: "flex", fontSize: 26 }}>MorphKit{tool ? " / " + tool.category : ""}</div>
      <div style={{ display: "flex", fontSize: 58, fontWeight: 700 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", border: "2px solid #cbd7c8", borderRadius: 18, overflow: "hidden" }}>
        <div style={{ display: "flex", fontSize: 32, padding: "18px 24px", background: "#22372b", color: "#f5fbee" }}>{prompt}</div>
        <div style={{ display: "flex", fontSize: 26, padding: "18px 24px", background: "#fdfef9" }}>{sample.slice(0, 140)}</div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
