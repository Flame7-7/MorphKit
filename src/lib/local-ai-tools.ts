import { requireText, type RunTool } from "../tools/types";

export const run: RunTool = async (step, data, context) => {
  const input = requireText(data);
  if (input.length > 4500) throw new Error("Use up to 4,500 characters per local AI request.");
  const instructions: Record<string, string> = {
    aiSummarize: "Summarize the text in up to five concise sentences. Keep the source facts.",
    aiGrammar: "Fix grammar and spelling while preserving the original language and meaning.",
    aiTone: "Rewrite the text in a " + step.options.tone + " tone. Preserve the facts.",
    aiSentiment: "Label the sentiment as positive, negative, mixed, or neutral. Give one short reason.",
    aiKeywords: "Extract up to ten keywords or short phrases, one per line. Use the source language.",
    aiOutline: "Turn the text into a concise outline. Group related details and preserve facts.",
    aiTranslate: "Translate the text into " + step.options.language + ". Preserve names, numbers, and formatting.",
  };
  const instruction = instructions[step.tool];
  if (!instruction) throw new Error("Choose a local AI tool.");
  if (!context?.generateText) throw new Error("Open this tool in the browser workspace.");
  const signal = context?.signal ?? AbortSignal.timeout(240_000);
  return { kind: "text", text: await context.generateText(instruction, input, signal, context.onProgress ?? (() => {})) };
};
