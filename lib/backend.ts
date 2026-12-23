import "server-only";

export async function backendGet(path: `/api/${string}`, body?: object, session?: string, stream?:AbortSignal) {
  const backendUrl = process.env.BACKEND_URL;
  const accessKey = process.env.BACKEND_ACCESS_KEY;
  if (!backendUrl || !accessKey || !/^[a-f0-9]{64}$/.test(accessKey)) return null;

  const publicCatalog =
    !session &&
    !body &&
    (path === "/api/products/info/home" || path === "/api/products/info/rate" || path === "/api/products/info/categories" ||
      /^\/api\/products(?:\?page=\d{1,4}|\/[a-z0-9-]+)$/.test(path));
  try {
    const base = new URL(backendUrl);
    const url = new URL(path, base);
    const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (
      url.origin !== base.origin ||
      url.username ||
      url.password ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && loopback))
    )
      return null;

    return await fetch(url, {
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
      headers: {
        Authorization: `Bearer ${accessKey}`,
        "Content-Type": "application/json",
        ...(session ? { "x-session": session } : {}),
      },
      ...(publicCatalog
        ? { next: { revalidate: 45, tags: ["catalog"] } }
        : { cache: "no-store" as const }),
      redirect: "error",
      signal: stream ?? AbortSignal.timeout(
        path === "/api/account/staff/product-action" ||
          path === "/api/account/staff/product" ||
          path === "/api/account/staff/image" || path === "/api/account/staff/categories" ||
          path === "/api/account/profile/photo" || path.startsWith("/api/account/inquiries") || path.startsWith("/api/account/proofs/")
          ? 25000
          : 6500,
      ),
    });
  } catch {
    return null;
  }
}
