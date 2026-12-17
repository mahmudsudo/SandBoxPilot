import { timingSafeEqual } from "node:crypto";

export function isWorkspaceAuthorized(request: Request): boolean {
  const expected = process.env.SANDBOXPILOT_WORKER_TOKEN;
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);
  const provided = match?.[1];

  if (!expected || !provided) return false;

  const expectedBytes = Buffer.from(expected);
  const providedBytes = Buffer.from(provided);
  return expectedBytes.length === providedBytes.length &&
    timingSafeEqual(expectedBytes, providedBytes);
}
