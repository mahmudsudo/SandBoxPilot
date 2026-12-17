import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MonidApiError, monidRequest } from "@/lib/monid";
import { isWorkspaceAuthorized } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

const priceSchema = z.object({
  type: z.enum(["PER_CALL", "PER_RESULT"]),
  amount: z.number().nonnegative(),
  flatFee: z.number().nonnegative().nullable().optional(),
  currency: z.string().min(1).optional()
});

const schema = z.discriminatedUnion("operation", [
  z.object({
    operation: z.literal("discover"),
    query: z.string().min(1).max(300),
    limit: z.number().int().min(1).max(20).optional()
  }),
  z.object({
    operation: z.literal("inspect"),
    provider: z.string().min(1).max(120),
    endpoint: z.string().min(1).max(160)
  }),
  z.object({
    operation: z.literal("run"),
    provider: z.string().min(1).max(120),
    endpoint: z.string().min(1).max(160),
    input: z.record(z.string(), z.unknown()),
    approved: z.literal(true),
    expectedPrice: priceSchema
  })
]);

function errorResponse(error: unknown) {
  if (error instanceof MonidApiError) {
    const response = NextResponse.json(
      { ok: false, error: error.message, requestId: error.requestId },
      { status: error.status }
    );
    if (error.requestId) response.headers.set("x-request-id", error.requestId);
    return response;
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json({ ok: false, error: "Invalid request.", issues: error.issues }, { status: 400 });
  }
  return NextResponse.json(
    { ok: false, error: error instanceof Error ? error.message : "Monid request failed." },
    { status: 500 }
  );
}

export async function POST(request: NextRequest) {
  if (!isWorkspaceAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = schema.parse(await request.json());
    let result: unknown;

    if (body.operation === "discover") {
      result = await monidRequest("/discover", { query: body.query, limit: body.limit ?? 5 });
    } else if (body.operation === "inspect") {
      result = await monidRequest("/inspect", { provider: body.provider, endpoint: body.endpoint });
    } else {
      const details = await monidRequest<{ price?: z.infer<typeof priceSchema> }>(
        "/inspect",
        { provider: body.provider, endpoint: body.endpoint }
      );
      const current = details.price;
      const approved = body.expectedPrice;
      if (
        !current ||
        current.type !== approved.type ||
        current.amount !== approved.amount ||
        (current.flatFee ?? null) !== (approved.flatFee ?? null) ||
        (current.currency ?? "USD") !== (approved.currency ?? "USD")
      ) {
        return NextResponse.json({
          ok: false,
          error: "Endpoint pricing changed since inspection. Inspect it again before approving execution."
        }, { status: 409 });
      }
      result = await monidRequest("/run", {
        provider: body.provider,
        endpoint: body.endpoint,
        input: body.input
      });
    }

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return errorResponse(error);
  }
}
