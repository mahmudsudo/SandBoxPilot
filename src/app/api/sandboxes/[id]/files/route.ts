import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSandbox } from "@/lib/sandboxes";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";

function safeWorkspacePath(value: string) {
  return value.length <= 512 && (value === "/workspace" || value.startsWith("/workspace/")) &&
    !value.split("/").some((part) => part === ".." || part === ".");
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const entry = getSandbox(id);
  if (!entry) return NextResponse.json({ error: "Sandbox not found." }, { status: 404 });
  const path = request.nextUrl.searchParams.get("path") || "/workspace";
  const file = request.nextUrl.searchParams.get("file");
  const target = file || path;
  if (!safeWorkspacePath(target)) return NextResponse.json({ error: "Only paths inside /workspace are accessible." }, { status: 400 });
  try {
    const fs = entry.sandbox.fs();
    if (file) return NextResponse.json({ path: file, content: await fs.readToString(file) });
    const items = await fs.list(path);
    return NextResponse.json({ path, entries: items.map((item) => ({ path: item.path, kind: item.kind })) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Filesystem request failed." }, { status: 500 });
  }
}

const writeSchema = z.object({
  path: z.string().min(1).max(512).refine(safeWorkspacePath, "Path must stay inside /workspace."),
  content: z.string().max(100_000)
});
export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const entry = getSandbox(id);
  if (!entry) return NextResponse.json({ error: "Sandbox not found." }, { status: 404 });
  try {
    const { path, content } = writeSchema.parse(await request.json());
    await entry.sandbox.fs().write(path, content);
    return NextResponse.json({ saved: true, path, bytes: Buffer.byteLength(content, "utf8") });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "File write failed." }, { status: 400 });
  }
}
