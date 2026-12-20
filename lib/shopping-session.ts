import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";

export async function shoppingSession() {
  const token = (await cookies()).get("mj-session")?.value;
  // Prevent an old tab's pending changes from being applied to a different login.
  const key = token
    ? createHash("sha256")
        .update("store-lists:" + token)
        .digest("hex")
        .slice(0, 32)
    : "guest";
  return { token, key };
}
