import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSandbox } from "@/lib/sandboxes";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;
const schema = z.object({ language: z.enum(["python","node"]), code: z.string().min(1).max(12_000) });

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  const { id } = await context.params;
  const entry = getSandbox(id);
  if (!entry) return NextResponse.json({ error: "Sandbox not found on this worker." }, { status: 404 });
  try {
    const { language, code } = schema.parse(await request.json());
    const command = language === "python" ? "python3" : "node";
    const handle = await entry.sandbox.execStreamWith(command, (exec) => exec.args(["-c", code]).timeoutMilliseconds(30_000));
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of handle) {
            if (event.kind === "stdout" || event.kind === "stderr") {
              const value = typeof event.data === "string" ? event.data : new TextDecoder().decode(event.data);
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ kind: event.kind, data: value })}\n\n`));
            } else if (event.kind === "exited") {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ kind: "exited", code: event.code })}\n\n`));
            }
          }
          controller.close();
        } catch (error) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ kind: "error", message: error instanceof Error ? error.message : "Streaming execution failed" })}\n\n`));
          controller.close();
        }
      }
    });
    return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not start execution stream." }, { status: 500 });
  }
}
