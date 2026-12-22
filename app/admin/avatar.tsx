"use client";
import {useState} from "react";

export function Avatar({src, fallback, className}:{src?:string;fallback:string;className?:string}){
  const [failed,setFailed]=useState<string>();
  return <b className={className}>{src && failed!==src
    ? <img className="panelPortrait" alt="" loading="lazy" src={src} onError={()=>setFailed(src)}/>
    : fallback}</b>;
}
