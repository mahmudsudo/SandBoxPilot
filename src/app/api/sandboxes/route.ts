import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MiB, Sandbox } from "microsandbox";
import { saveSandbox, listSandboxes } from "@/lib/sandboxes";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

const createSchema = z.object({ language: z.enum(["python","node"]).default("python"), name: z.string().regex(/^[a-z0-9-]{3,40}$/).optional() });

export async function GET(request: NextRequest) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  return NextResponse.json({ sandboxes: listSandboxes() });
}
export async function POST(request: NextRequest) {
  if (process.env.ENABLE_SANDBOX_EXECUTION !== "true") return NextResponse.json({ error: "Sandbox execution is disabled. Enable it after configuring Microsandbox Cloud." }, { status: 503 });
  if (process.env.MSB_BACKEND === "cloud" && !process.env.MSB_API_KEY) return NextResponse.json({ error: "Microsandbox Cloud is selected but MSB_API_KEY is missing." }, { status: 503 });
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized worker request." }, { status: 401 });
  try {
    if (listSandboxes().length >= 4) return NextResponse.json({ error: "This worker is at its four-sandbox limit. Stop an idle VM before creating another." }, { status: 429 });
    const body = createSchema.parse(await request.json());
    const id = crypto.randomUUID();
    const name = body.name ? `${body.name}-${id.slice(0,6)}` : `pilot-${id.slice(0,8)}`;
    const image = body.language === "python" ? "python:3.12-alpine" : "node:22-alpine";
    const sandbox = await Sandbox.builder(name).image(image).cpus(1).memory(MiB(512)).create();
    await sandbox.exec("mkdir", ["-p", "/workspace"]);
    saveSandbox(id, { sandbox, createdAt: Date.now(), owner: "worker" });
    return NextResponse.json({ id, name, status: "running", language: body.language }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sandbox creation failed." }, { status: 500 });
  }
}
