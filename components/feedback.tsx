"use client";
import { createPortal } from "react-dom";
import { useEffect, useSyncExternalStore, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { notices, type Notice } from "../lib/notices";

type Message = {text:string; error:boolean; dialog?:HTMLDialogElement|null};
let current:Message|null=null;
const listeners=new Set<()=>void>();
function subscribe(fn:()=>void){
  listeners.add(fn);
  return ()=>{listeners.delete(fn)};
}
function dismiss(){
  current=null;
  listeners.forEach(fn=>fn());
}
export function toast(text:string,error=false,dialog?:HTMLDialogElement|null){
  if(!text)return;
  current={text,error,dialog};
  listeners.forEach(fn=>fn());
}

function RedirectFeedback(){
  const path=usePathname(), query=useSearchParams();
  useEffect(()=>{
    const code=document.cookie.split("; ").find(c=>c.startsWith("mj-feedback="))?.split("=")[1];
    if(!code)return;
    document.cookie="mj-feedback=; Max-Age=0; Path=/; SameSite=Lax";
    if(Object.hasOwn(notices,code))toast(notices[code as Notice],/failed|cleanup/i.test(code));
  },[path,query]);
  return null;
}

export function Feedback(){
  const message=useSyncExternalStore(subscribe,()=>current,()=>null);
  useEffect(()=>{
    if(!message)return;
    const timer=setTimeout(()=>{if(current===message)dismiss()},message.error?6000:4000);
    return ()=>clearTimeout(timer);
  },[message]);
  const content=message && <div className="siteToast" role={message.error?"alert":"status"}>
      {message.error?<CircleAlert/>:<CheckCircle2/>}
      <span>{message.text}</span>
      <button type="button" aria-label="Dismiss notification" onClick={dismiss}><X size={18}/></button>
    </div>;
  return <>
    <Suspense fallback={null}><RedirectFeedback/></Suspense>
    {message?.dialog?.open ? createPortal(content,message.dialog) : content}
  </>;
}
