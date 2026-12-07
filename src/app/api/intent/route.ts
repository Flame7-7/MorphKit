import "server-only";
import { TypeSafeClient } from "@typesafe-ai/sdk";
import { z } from "zod";
import { classifyLocal } from "@/lib/intent";
import { classifyJev } from "@/lib/jev";
import { MAX_PROMPT } from "@/lib/workflow";

export const runtime = "nodejs";
const input = z.strictObject({ prompt: z.string().trim().min(1).max(MAX_PROMPT) });
const requestLimit = 4096;
const calls: number[] = [];

export function GET() {
  return reply({ configured: Boolean(process.env.TYPESAFE_API_KEY?.trim()) });
}

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing request body.");
  const decoder = new TextDecoder();
  let body = "";
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > requestLimit) {
      await reader.cancel();
      throw new Error("Request is too large.");
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode()) as unknown;
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply({ error: "Send requests from the MorphKit page." }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return reply({ error: "Expected a JSON request." }, 415);
  }
  let prompt: string;
  try {
    prompt = input.parse(await readBody(request)).prompt;
  } catch {
    return reply({ error: "Send a prompt between 1 and " + MAX_PROMPT + " characters." }, 400);
  }

  let notice = "Jev is unavailable here. The local parser handled this request.";
  const key = process.env.TYPESAFE_API_KEY?.trim();
  if (key) {
    const now = Date.now();
    while (calls.length && now - calls[0] >= 60_000) calls.shift();
    if (calls.length < 12) {
      calls.push(now);
      try {
        const client = new TypeSafeClient({
          apiKey: key,
          baseURL: "https://api.typesafe.ai",
          defaultModel: process.env.TYPESAFE_MODEL?.trim() || "jev-latest",
          logLevel: "off",
          timeout: 4500,
          retry: { maxRetries: 0 },
        });
        return reply({ plan: await classifyJev(prompt, client, request.signal), source: "jev" });
      } catch {
        notice = "Jev couldn’t build this workflow. The local parser handled this request.";
      }
    } else {
      notice = "Jev has reached its request limit. The local parser handled this request.";
    }
  }
  try {
    return reply({ plan: classifyLocal(prompt), source: "regex", notice });
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : "Couldn’t build a workflow." }, 422);
  }
}
