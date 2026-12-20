import {cookies} from "next/headers";
import {backendGet} from "../../../lib/backend";

export async function GET(){
  const token=(await cookies()).get("mj-session")?.value;
  const headers={"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff"};
  const result=token && await backendGet("/api/account/profile/photo",undefined,token);
  if(!result || !result.ok || result.headers.get("content-type")!=="image/jpeg")
    return new Response(null,{status:404,headers});
  return new Response(result.body,{headers:{...headers,"Content-Type":"image/jpeg"}});
}
