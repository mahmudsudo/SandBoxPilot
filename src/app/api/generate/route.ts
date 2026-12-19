import { NextRequest } from "next/server";
import { generateSystemPrompt } from "@openuidev/lang-core";
import librarySpec from "@/lib/openui.spec.json";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

type StreamChunk = { choices?: Array<{ delta?: { content?: unknown } }> };

const openUiSystemPrompt = generateSystemPrompt({
  cloud: true,
  library: librarySpec,
  promptOptions: {
    preamble: [
      "You are SandboxPilot, an AI execution operator.",
      "Respond with compact task-specific interfaces, not walls of prose.",
      "Always start with root = Stack([...]).",
      "Use only registered components and their declared properties.",
      "Never claim a task was executed unless a verified execution result is included in the conversation.",
      "Do not emit executable JavaScript, HTML, or arbitrary components.",
      "When presenting a plan, label it as a plan. Distinguish verified output from suggestions."
    ].join(" ")
  }
});

export async function POST(request: NextRequest) {
  if (!isWorkspaceAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return new Response("Invalid JSON", { status: 400 }); }
  const prompt = (body as { prompt?: unknown })?.prompt;
  if (typeof prompt !== "string" || prompt.trim().length < 2 || prompt.length > 2000) {
    return new Response("Prompt must be 2–2000 characters.", { status: 400 });
  }
  const apiKey = process.env.THESYS_API_KEY;
  if (!apiKey) return new Response("THESYS_API_KEY is not configured.", { status: 503 });

  const upstream = await fetch("https://api.thesys.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENUI_MODEL || "openai/gpt-6.2-sol",
      messages: [{ role: "system", content: openUiSystemPrompt }, { role: "user", content: prompt }],
      stream: true
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(55_000)
  });

  if (!upstream.ok) {
    const detail = await upstream.text();
    return new Response(detail || "OpenUI generation provider failed.", {
      status: upstream.status,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
  if (!upstream.body) return new Response("Provider returned an empty stream.", { status: 502 });

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newline = buffer.indexOf("\n");
          while (newline !== -1) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            if (line.startsWith("data:")) {
              const payload = line.slice(5).trim();
              if (payload && payload !== "[DONE]") {
                try {
                  const chunk = JSON.parse(payload) as StreamChunk;
                  const content = chunk.choices?.[0]?.delta?.content;
                  if (typeof content === "string") controller.enqueue(encoder.encode(content));
                } catch {
                  // Ignore non-JSON provider keepalive/event lines.
                }
              }
            }
            newline = buffer.indexOf("\n");
          }
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      } finally {
        reader.releaseLock();
      }
    },
    cancel() { void reader.cancel(); }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
