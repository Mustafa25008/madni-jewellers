import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { backendGet } from "./backend";
export type Shopper = { name: string; email: string; phone?: string; avatar?:string; shipping?: {address:string; city:string; province:string; postal?:string} };
export const shopper = cache(async (): Promise<Shopper | null> => {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return null;
  const result = await backendGet("/api/account/profile", undefined, token);
  return result?.ok ? result.json() : null;
});
