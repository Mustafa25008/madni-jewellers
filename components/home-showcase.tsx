"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import styles from "./home-showcase.module.css";

type Entry = {kind:"image"|"video";url:string};
export function HomeShowcase({section,entries}:{section:"hero"|"bridal";entries?:Entry[]}){
  const hero=section==="hero";
  const poster=hero?"/hero.jpg":"/bridal.jpg";
  const defaults:Entry[]=hero?[{kind:"image",url:poster}]:[{kind:"video",url:"/bridal.mp4"}];
  const list=entries?.length?entries:defaults;
  return <Player key={JSON.stringify(list)} list={list} hero={hero} poster={poster}/>;
}

function Player({list,hero,poster}:{list:Entry[];hero:boolean;poster:string}){
  const [index,select]=useState(0);
  const [paused,pause]=useState(false);
  const [visible,show]=useState(false);
  const [failed,fail]=useState<string[]>([]);
  const root=useRef<HTMLDivElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const available=list.filter(item=>!failed.includes(item.url));
  const current=available[index%available.length];
  const next=()=>select(i=>i+1);
  const playing=visible&&!paused;
  useEffect(()=>{
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    if(reduced.matches|| (navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)pause(true);
    let inside=false;
    const sync=()=>show(inside&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;sync()});
    observer.observe(root.current!);
    document.addEventListener("visibilitychange",sync);
    return ()=>{observer.disconnect();document.removeEventListener("visibilitychange",sync)};
  },[]);
  useEffect(()=>{
    const el=video.current;
    if(!el)return;
    if(!playing){el.pause();return}
    void el.play().catch(error=>{
      if(el!==video.current||error.name==="AbortError")return;
      if(error.name==="NotAllowedError")pause(true);
    });
  },[playing,current?.url]);
  const error=()=>{if(current)fail(old=>[...old,current.url])};
  return <div className={styles.frame} ref={root}>
    {current?.kind==="video"?<>
      <video key={current.url} ref={video} muted playsInline preload="none" poster={poster}
        src={current.url} loop={available.length===1} onEnded={next} onError={error}
        aria-label={hero?"Jewellery showcase":"Bridal jewellery"}/>
      <button type="button" aria-label={paused?"Play video":"Pause video"} onClick={()=>pause(!paused)}>
        {paused?<Play size={17}/>:<Pause size={17}/>}
      </button>
    </>:<img src={current?.url??poster} onError={error} alt={hero?"Fine jewellery":"Bridal jewellery"}
       loading={hero?"eager":"lazy"} fetchPriority={hero?"high":"auto"}/>}
  </div>;
}
