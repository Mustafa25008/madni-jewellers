import {cookies} from "next/headers";
import {backendGet} from "../../../lib/backend";

export async function GET(req:Request){
 const token=(await cookies()).get("mj-session")?.value;
 if(!token)return new Response(null,{status:401});
 const query=new URL(req.url).searchParams;
 const mode=query.get("mode"),id=query.get("customer")||"";
 if(id&&!/^[0-9a-f]{64}$/.test(id))return new Response(null,{status:400});
 const suffix=mode==="events"?"/events":mode==="badge"?"/badge":mode==="avatar"?"/avatar/"+id:
  "?customer="+id+"&before="+encodeURIComponent(query.get("before")||"");
 const result=await backendGet(`/api/account/inquiries/chat${suffix}`,undefined,token,mode==="events"?req.signal:undefined);
 if(!result?.ok)return new Response(null,{status:result?.status||503});
 const type=mode==="events"?"text/event-stream":mode==="avatar"?"image/jpeg":"application/json";
 if(!result.headers.get("content-type")?.startsWith(type))return new Response(null,{status:502});
 return new Response(result.body,{headers:{"Content-Type":type,"Cache-Control":"private, no-store","X-Accel-Buffering":"no","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
}