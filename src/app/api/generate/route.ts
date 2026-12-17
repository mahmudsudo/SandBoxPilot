import OpenAI from "openai";
import { NextRequest } from "next/server";
import { openUiSystemPrompt } from "@/lib/openui";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!isWorkspaceAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return new Response("Invalid JSON", { status: 400 }); }
  const prompt = (body as { prompt?: unknown })?.prompt;
  if (typeof prompt !== "string" || prompt.trim().length < 2 || prompt.length > 2000) return new Response("Prompt must be 2–2000 characters.", { status: 400 });
  if (!process.env.THESYS_API_KEY) return new Response("THESYS_API_KEY is not configured.", { status: 503 });

  const client = new OpenAI({ apiKey: process.env.THESYS_API_KEY, baseURL: "https://api.thesys.dev/v1" });
  const completion = await client.chat.completions.create({
    model: process.env.OPENUI_MODEL || "c1/anthropic/claude-sonnet-4",
    messages: [{ role: "system", content: openUiSystemPrompt }, { role: "user", content: prompt }],
    stream: true
  });
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of completion) {
          const content = chunk.choices[0]?.delta?.content;
          if (typeof content === "string") controller.enqueue(encoder.encode(content));
        }
        controller.close();
      } catch (error) { controller.error(error); }
    }
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Content-Type-Options": "nosniff" } });
}
