const BASE_URL = process.env.MONID_API_BASE_URL || "https://api.monid.ai/v1";

export class MonidApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly requestId?: string
  ) {
    super(message);
    this.name = "MonidApiError";
  }
}

export async function monidRequest<T>(path: string, body?: unknown): Promise<T> {
  const key = process.env.MONID_API_KEY;
  if (!key) throw new MonidApiError("MONID_API_KEY is not configured.", 503);

  const response = await fetch(`${BASE_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30_000)
  });

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "message" in data &&
      typeof data.message === "string"
        ? data.message
        : `Monid API error: ${response.status}`;
    throw new MonidApiError(message, response.status, response.headers.get("x-request-id") ?? undefined);
  }

  return data as T;
}
