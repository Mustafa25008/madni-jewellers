"use server";
import {cookies} from "next/headers";
import {revalidatePath} from "next/cache";
import {backendGet} from "../lib/backend";

export async function saveProfile(data:FormData){
  const token=(await cookies()).get("mj-session")?.value;
  if(!token)return 401;
  const body=Object.fromEntries(data);
  const photo=body.task==="upload"||body.task==="remove";
  if(body.task==="upload"){
    const file=body.image;
    if(!(file instanceof File)||!file.size||file.size>2000000||!["image/jpeg","image/png","image/webp"].includes(file.type))return 400;
    body.image=Buffer.from(await file.arrayBuffer()).toString("base64");
  }
  const result=await backendGet(photo?"/api/account/profile/photo":body.task==="password"?"/api/account/profile/password":"/api/account/profile",body,token);
  if(result?.ok)revalidatePath("/","layout");
  return result?.status??503;
}
