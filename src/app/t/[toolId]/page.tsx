import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LaunchMorphKit } from "@/components/launch-morphkit";
import { acceptsFiles, toolDetails, toolIds, type FileKind, type ToolId } from "@/lib/tools";

type Props = { params: Promise<{ toolId: string }> };

export function generateStaticParams() {
  return toolIds.map((toolId) => ({ toolId }));
}

export const dynamicParams = false;

async function getTool(params: Props["params"]) {
  const { toolId } = await params;
  if (!toolIds.includes(toolId as ToolId)) notFound();
  return { ...toolDetails(toolId as ToolId), id: toolId as ToolId };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = await getTool(params);
  const title = tool.title + " | MorphKit";
  return { title, description: tool.description, openGraph: { title, description: tool.description, type: "website",
    url: "/t/" + tool.id, images: [{ url: "/og/" + tool.id, width: 1200, height: 630, alt: tool.title }] },
    twitter: { card: "summary_large_image", images: ["/og/" + tool.id] }, alternates: { canonical: "/t/" + tool.id } };
}

export default async function ToolPage({ params }: Props) {
  const tool = await getTool(params);
  const kind = tool.input;
  const file: { kind: FileKind; accept?: string } | undefined =
    kind === "images" || kind === "pdfs" || kind === "video" || kind === "audio" || kind === "files" ?
    { kind, accept: acceptsFiles[kind] } : undefined;
  return <LaunchMorphKit tool={{ id: tool.id, title: tool.title,
    sentence: tool.examples[0]?.prompt ?? tool.title, file }} />;
}
