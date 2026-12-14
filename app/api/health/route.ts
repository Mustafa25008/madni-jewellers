import { backendGet } from "../../../lib/backend";

export const runtime = "nodejs";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  const response = await backendGet("/api/health");
  const result = response?.ok ? await response.json().catch(() => null) : null;
  if (result?.status === "ok") {
    return Response.json({ status: "ok" }, { headers });
  }

  return Response.json({ status: "unavailable" }, { status: 503, headers });
}
