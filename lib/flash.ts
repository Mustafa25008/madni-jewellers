import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Notice } from "./notices";

// One short-lived message code for server actions that navigate away.
export async function finish(path:string, code:Notice):Promise<never> {
  (await cookies()).set("mj-feedback",code,{path:"/",sameSite:"lax",maxAge:30});
  redirect(path);
}
