const BASE_URL = "https://api.monid.ai/v1";

export async function monidRequest<T>(path: string, body?: unknown): Promise<T> {
  const key = process.env.MONID_API_KEY;
  if (!key) throw new Error("MONID_API_KEY is not configured.");
  const response = await fetch(`${BASE_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Monid API error: ${response.status}`);
  return data as T;
}
