"use client";
import {useEffect,useState} from "react";

const listeners=new Set<(count:number)=>void>();
let disconnect:()=>void;
let latest=0;
export function useChatUnread(){
 const [count,setCount]=useState(0);
 useEffect(()=>{
  listeners.add(setCount);setCount(latest);
  const unsubscribe=()=>{listeners.delete(setCount);if(!listeners.size){disconnect();latest=0}};
  if(listeners.size>1)return unsubscribe;
  let active=true,seq=0;
  async function refresh(){
   if(document.hidden)return;
   const n=++seq;
   try{
    const result=await fetch("/api/chat?mode=badge",{cache:"no-store"});
    if(result.ok){
     const data=await result.json();
     if(active&&n===seq){latest=data.count;listeners.forEach(f=>f(latest))}
    }
   }catch{}
  }
  const channel=new EventSource("/api/chat?mode=events");
  channel.onopen=()=>{refresh();window.dispatchEvent(new Event("mj-refresh"))};
  channel.onmessage=event=>{
   const detail=JSON.parse(event.data);
   if(detail.type==="refresh")refresh();
   window.dispatchEvent(new CustomEvent("mj-chat",{detail}));
  };
  const timer=setInterval(refresh,60000);
  document.addEventListener("visibilitychange",refresh);
  void refresh();
  disconnect=()=>{active=false;channel.close();clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  return unsubscribe;
 },[]);
 return count;
}
export function ChatBadge(){
 const count=useChatUnread();
 return count?<span style={{background:"#b98735",color:"white",fontSize:12,lineHeight:"20px",padding:"0 7px",borderRadius:16,marginLeft:"auto"}}>{count}</span>:null;
}