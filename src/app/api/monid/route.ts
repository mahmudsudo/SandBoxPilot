import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { monidRequest } from "@/lib/monid";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
const schema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("discover"), query: z.string().min(2).max(300), limit: z.number().int().min(1).max(10).optional() }),
  z.object({ operation: z.literal("inspect"), provider: z.string().min(1).max(120), endpoint: z.string().min(1).max(160) }),
  z.object({ operation: z.literal("run"), provider: z.string().min(1).max(120), endpoint: z.string().min(1).max(160), input: z.record(z.string(), z.unknown()), approved: z.literal(true), expectedPrice: z.number().nonnegative() })
]);
export async function POST(request: NextRequest) {
  if (!isWorkspaceAuthorized(request)) return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    const body = schema.parse(await request.json());
    let result: unknown;
    if (body.operation === "discover") {
      result = await monidRequest("/discover", { query: body.query, limit: body.limit ?? 5 });
    } else if (body.operation === "inspect") {
      result = await monidRequest("/inspect", { provider: body.provider, endpoint: body.endpoint });
    } else {
      const details = await monidRequest<{ price?: { amount?: number } }>("/inspect", { provider: body.provider, endpoint: body.endpoint });
      if (details.price?.amount !== body.expectedPrice) {
        return NextResponse.json({ ok: false, error: "Endpoint price changed since inspection. Inspect it again before approving execution." }, { status: 409 });
      }
      result = await monidRequest("/run", { provider: body.provider, endpoint: body.endpoint, input: body.input });
    }
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Monid request failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
