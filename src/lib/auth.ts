import { timingSafeEqual } from "node:crypto";

export function isWorkspaceAuthorized(request: Request): boolean {
  const expected = process.env.SANDBOXPILOT_WORKER_TOKEN;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!expected || !provided) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}
