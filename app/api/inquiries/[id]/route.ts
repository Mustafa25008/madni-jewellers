import {cookies} from "next/headers";
import {backendGet} from "../../../../lib/backend";

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const session=(await cookies()).get("mj-session")?.value;
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin","Referrer-Policy":"no-referrer"};
  if(!session||!/^[a-f0-9]{24}$/.test(id))return new Response(null,{status:404,headers});
  const result=await backendGet(`/api/account/inquiries/${id}${new URL(_request.url).searchParams.has("thumb")?"?thumb=1":""}`,undefined,session);
  if(!result?.ok||result.headers.get("content-type")!=="image/jpeg")return new Response(null,{status:404,headers});
  return new Response(result.body,{headers:{...headers,"Content-Type":"image/jpeg","Content-Disposition":"inline; filename=design.jpg"}});
}
