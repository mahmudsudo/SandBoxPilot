import { NextRequest, NextResponse } from "next/server";
import { removeSandbox } from "@/lib/sandboxes";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  const { id } = await context.params;
  const entry = removeSandbox(id);
  if (!entry) return NextResponse.json({ error: "Sandbox not found." }, { status: 404 });
  try { await entry.sandbox.stop(); return NextResponse.json({ stopped: true, id }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Stop failed." }, { status: 500 }); }
}
