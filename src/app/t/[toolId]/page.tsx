import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LaunchMorphKit } from "@/components/launch-morphkit";
import { toolDetails, toolIds, type ToolId } from "@/lib/tools";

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
    url: "/t/" + tool.id }, alternates: { canonical: "/t/" + tool.id } };
}

export default async function ToolPage({ params }: Props) {
  const tool = await getTool(params);
  return <LaunchMorphKit total={toolIds.length} tool={{ id: tool.id, title: tool.title,
    description: tool.description, examples: tool.examples.map(({ prompt }) => prompt) }} />;
}
