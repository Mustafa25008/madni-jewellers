"use server";
import {cookies} from "next/headers";
import {backendGet} from "../lib/backend";
import {imageError} from "../lib/images";

export async function sendChat(form:FormData){
 const token=(await cookies()).get("mj-session")?.value;
 if(!token)return false;
 const file=form.get("image");
 form.delete("image");
 if(file instanceof File&&imageError(file))return false;
 const body:Record<string,unknown>=Object.fromEntries(form);
 const quote=body.op==="quote";
 if(quote)for(const k of ["rate","charges","extras","hours","weight"])body[k]=Number(body[k]);
 if(body.op==="receipt")body.seen=body.seen==="true";
 if(body.op==="hold")body.hold=body.hold==="true";
 if(file instanceof File)body.image=Buffer.from(await file.arrayBuffer()).toString("base64");
 const result=await backendGet(quote?"/api/account/inquiries/reply":"/api/account/inquiries/chat",body,token);
 return !!result?.ok;
}