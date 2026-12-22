import {cookies} from "next/headers";
import {backendGet} from "../../../lib/backend";

export async function GET(request:Request){
  const token=(await cookies()).get("mj-session")?.value;
  const headers={"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff"};
  const id=new URL(request.url).searchParams.get("customer");
  if(id!==null && !/^[a-f0-9]{64}$/.test(id)) return new Response(null,{status:404,headers});
  const path:`/api/${string}`=id?`/api/account/staff/customers/${id}/photo`:"/api/account/profile/photo";
  const result=token && await backendGet(path,undefined,token);
  if(!result || !result.ok || result.headers.get("content-type")!=="image/jpeg")
    return new Response(null,{status:404,headers});
  return new Response(result.body,{headers:{...headers,"Content-Type":"image/jpeg"}});
}
