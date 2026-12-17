import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MiB, Sandbox } from "microsandbox";
import { saveSandbox, listSandboxes } from "@/lib/sandboxes";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(request: NextRequest) {
  const expected = process.env.SANDBOXPILOT_WORKER_TOKEN;
  return expected && request.headers.get("authorization") === `Bearer ${expected}`;
}
const createSchema = z.object({ language: z.enum(["python","node"]).default("python"), name: z.string().regex(/^[a-z0-9-]{3,40}$/).optional() });

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  return NextResponse.json({ sandboxes: listSandboxes() });
}
export async function POST(request: NextRequest) {
  if (process.env.ENABLE_SANDBOX_EXECUTION !== "true") return NextResponse.json({ error: "Sandbox execution is disabled. Enable it only on a dedicated supported worker." }, { status: 503 });
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  try {
    const body = createSchema.parse(await request.json());
    const id = crypto.randomUUID();
    const name = body.name ? `${body.name}-${id.slice(0,6)}` : `pilot-${id.slice(0,8)}`;
    const image = body.language === "python" ? "python:3.12-alpine" : "node:22-alpine";
    const sandbox = await Sandbox.builder(name).image(image).cpus(1).memory(MiB(512)).create();
    saveSandbox(id, { sandbox, createdAt: Date.now(), owner: "worker" });
    return NextResponse.json({ id, name, status: "running", language: body.language }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sandbox creation failed." }, { status: 500 });
  }
}
