import { NextRequest, NextResponse } from "next/server";
import { getSandbox } from "@/lib/sandboxes";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const entry = getSandbox(id);
  if (!entry) return NextResponse.json({ error: "Sandbox not found." }, { status: 404 });
  try {
    const m = await entry.sandbox.metrics();
    return NextResponse.json({
      timestamp: m.timestamp,
      cpuPercent: m.cpuPercent,
      memoryBytes: m.memoryBytes,
      memoryLimitBytes: m.memoryLimitBytes,
      diskReadBytes: m.diskReadBytes,
      diskWriteBytes: m.diskWriteBytes,
      netRxBytes: m.netRxBytes,
      netTxBytes: m.netTxBytes
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Metrics unavailable." }, { status: 500 });
  }
}
