import { NextRequest, NextResponse } from "next/server";
import { monidRequest } from "@/lib/monid";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export async function GET(request: NextRequest, context: { params: Promise<{ runId: string }> }) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    const { runId } = await context.params;
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(runId)) return NextResponse.json({ error: "Invalid Monid run ID." }, { status: 400 });
    const result = await monidRequest(`/runs/${encodeURIComponent(runId)}`);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to retrieve Monid run." }, { status: 400 });
  }
}
