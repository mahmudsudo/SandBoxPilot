import { NextResponse } from "next/server";

export const runtime = "nodejs";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "sandboxpilot",
    sandboxExecutionEnabled: process.env.ENABLE_SANDBOX_EXECUTION === "true"
  });
}
