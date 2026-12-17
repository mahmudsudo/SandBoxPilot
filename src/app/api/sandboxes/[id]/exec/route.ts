import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSandbox } from "@/lib/sandboxes";

export const runtime = "nodejs";
export const maxDuration = 60;
const schema = z.object({ language: z.enum(["python","node"]), code: z.string().min(1).max(12_000) });
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const token = process.env.SANDBOXPILOT_WORKER_TOKEN;
  if (!token || request.headers.get("authorization") !== `Bearer ${token}`) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  const { id } = await context.params;
  const entry = getSandbox(id);
  if (!entry) return NextResponse.json({ error: "Sandbox not found on this worker. Worker-local sessions are ephemeral." }, { status: 404 });
  try {
    const { language, code } = schema.parse(await request.json());
    const command = language === "python" ? "python3" : "node";
    const output = await entry.sandbox.execWith(command, (exec) => exec.args(["-c", code]).timeout(30_000));
    const stdout = output.stdout().slice(0, 32_000);
    const stderr = output.stderr().slice(0, 32_000);
    return NextResponse.json({ success: output.success, exitCode: output.code, stdout, stderr, durationMs: Date.now() - entry.createdAt });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Execution failed." }, { status: 500 });
  }
}
