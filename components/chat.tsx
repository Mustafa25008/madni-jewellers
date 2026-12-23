"use client";
import {useCallback,useEffect,useRef,useState, type FormEvent} from "react";
import Link from "next/link";
import {ArrowLeft,Check,CheckCheck,FileText,Gem,ImageOff,Paperclip,Send,X} from "lucide-react";
import {sendChat} from "./chat-actions";
import {messageParts} from "../lib/chat-links";
import {checkImage,imageTypes,uploadHint} from "../lib/images";
import {money} from "../lib/bag";
import {toast} from "./feedback";
import {productPhotoUrl} from "./product-image";
import "./chat.css";

type Thread={_id:string;name:string;avatar:boolean;at:string;kind:string;text:string;total?:number;unread:number};
type Message={_id:string;part:number;kind:string;orderNumber?:string;name?:string;sku?:string;purity?:string;weight?:number;imageUrl?:string;
 events:{at:string;shop:boolean;text?:string;photo?:boolean;expired?:string;hold?:boolean;quoteSent?:boolean;total?:number;rate?:number;charges?:number;extras?:number;accepted?:string;expires?:string;replaced?:boolean}};
type State={staff:boolean;threads:Thread[];messages:Message[];more:boolean;seen?:string;delivered?:string};
const time=(at:string)=>new Date(at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
const day=(at:string)=>new Date(at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
function ThreadPreview({thread}:{thread:Thread}){
 const [typing,setTyping]=useState(false);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  function listen(event:Event){
   const {type,id}=(event as CustomEvent).detail;
   if(type!=="customerTyping"||id!==thread._id)return;
   setTyping(true);
   clearTimeout(timer);
   timer=setTimeout(()=>setTyping(false),3600);
  }
  window.addEventListener("mj-chat",listen);
  return ()=>{clearTimeout(timer);window.removeEventListener("mj-chat",listen)};
 },[thread._id]);
 if(typing)return <em className="mcTypingLabel">Typing...</em>;
 return <em>{thread.total?"Quote · "+money(thread.total):thread.text||(thread.kind==="Custom"?"Custom design":"Photo")}</em>;
}
function Avatar({person}:{person?:Thread}){
 return <span className="mcAvatar">{person?.avatar?<img alt="" src={"/api/chat?mode=avatar&customer="+person._id}/>:person?person.name.slice(0,1).toUpperCase():<Gem size={22}/>}</span>
}
function params(values:Record<string,string>){
 const form=new FormData();for(const [k,v] of Object.entries(values))form.set(k,v);return form;
}
async function compress(file:File){
 const error=await checkImage(file);if(error)throw Error(error);
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext("2d")!;ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image compression failed.")),"image/jpeg",.85));
 return new File([blob],"attachment.jpg",{type:"image/jpeg"});
}

export function Chat({staff=false,rate,order,customer=""}:{customer?:string;staff?:boolean;rate?:number;order?:string}){
 const [older,setOlder]=useState(false);
 const [data,setData]=useState<State>(),[error,setError]=useState(false),[typing,setTyping]=useState(false);
 const [quote,setQuote]=useState<Message|null>(),[draft,setDraft]=useState(""),[reference,setReference]=useState(order);
 const [file,setFile]=useState<File>(),[preview,setPreview]=useState(""),[busy,setBusy]=useState(false);
 const scroll=useRef<HTMLDivElement>(null),input=useRef<HTMLTextAreaElement>(null),upload=useRef<HTMLInputElement>(null);
 const seq=useRef(0),lock=useRef(false),lastTyped=useRef(0),request=useRef("");
 const active=data?.threads.find(t=>t._id===customer);
 const latest=data?.messages.at(-1)?.events.at;
 const refresh=useCallback(async(before="")=>{
  const n=++seq.current;
  try{
   const r=await fetch("/api/chat?customer="+customer+"&before="+before,{cache:"no-store"});
   if(!r.ok)throw Error();
   const result:State=await r.json();
   if(n!==seq.current)return;
   if(result.staff!==staff)throw Error();
   const box=scroll.current;
   const height=box?.scrollHeight||0;
   setData(prev=>{
    if(!prev?.messages.length||!result.messages.length)return result;
    if(before)return {...result,messages:[...result.messages,...prev.messages]};
    const first=result.messages[0];
    const index=prev.messages.findIndex(m=>m._id===first._id&&m.events.at===first.events.at);
    if(index<1)return result;
    return {...result,more:prev.more,messages:[...prev.messages.slice(0,index),...result.messages]};
   });
   if(before&&box)requestAnimationFrame(()=>{box.scrollTop+=box.scrollHeight-height});
   setError(false);
  }catch{if(n===seq.current)setError(true)}
 },[customer,staff]);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  const reload=()=>{if(!document.hidden)void refresh()};
  function event(ev:Event){
   const {type,id}=(ev as CustomEvent).detail;
   if(type==="refresh"){reload();return}
   if(staff?(!customer||id!==customer||type!=="customerTyping"):type!=="staffTyping")return;
   setTyping(true);clearTimeout(timer);timer=setTimeout(()=>setTyping(false),3600);
  }
  void refresh();
  window.addEventListener("mj-chat",event);window.addEventListener("mj-refresh",reload);
  document.addEventListener("visibilitychange",reload);
  const interval=setInterval(reload,30000);
  return ()=>{seq.current++;clearInterval(interval);clearTimeout(timer);window.removeEventListener("mj-chat",event);window.removeEventListener("mj-refresh",reload);document.removeEventListener("visibilitychange",reload)};
 },[refresh,staff,customer]);
 useEffect(()=>{
  setTyping(false);
  if(!latest)return;
  const box=scroll.current;if(box)box.scrollTop=box.scrollHeight;
  const read=()=>void sendChat(params({op:"receipt",customer,at:latest,seen:String(!document.hidden&&document.hasFocus())})).catch(()=>{});
  read();window.addEventListener("focus",read);document.addEventListener("visibilitychange",read);
  return ()=>{window.removeEventListener("focus",read);document.removeEventListener("visibilitychange",read)};
 },[customer,latest]);
 useEffect(()=>{
  const box=scroll.current;
  if(!typing||!box)return;
  const bubble=box.lastElementChild;
  if(bubble&&box.scrollHeight-box.clientHeight-box.scrollTop<=bubble.clientHeight+64){
   box.scrollTop=box.scrollHeight;
  }
 },[typing]);
 useEffect(()=>{
  if(!file){setPreview("");return}
  const url=URL.createObjectURL(file);setPreview(url);return ()=>URL.revokeObjectURL(url);
 },[file]);
 async function submit(form:FormData){
  if(lock.current)return;
  lock.current=true;setBusy(true);
  form.set("customer",customer);
  request.current ||= crypto.randomUUID();form.set("requestId",request.current);
  try{
   if(!await sendChat(form))throw Error();
   request.current="";
   if(form.get("op")==="send"){lastTyped.current=0;setDraft("");setFile(undefined);setReference(undefined)}
   if(form.get("op")==="quote"){setQuote(undefined);toast("Quote sent.")}
   await refresh();
  }catch{toast("Couldn’t save. Check the conversation and try again.",true)}
  finally{setBusy(false);lock.current=false}
 }
 function send(e:FormEvent){
  e.preventDefault();if(!draft.trim()&&!file)return;
  const form=params({op:"send",message:draft,orderNumber:reference||""});
  if(file)form.set("image",file);
  void submit(form);
 }
 const rows=data?.messages||[];
 if(staff&&!customer)return <div className="mc mcInbox">
 <div className="mcList" role="list" aria-label="Customer inquiries">
 {!data&&!error&&<p role="status">Loading…</p>}
 {error&&<button data-action="secondary" onClick={()=>refresh()}>Retry</button>}
 {data&&!data.threads.length&&<p>No conversations yet.</p>}
 {data?.threads.map(t=><div role="listitem" key={t._id}>
 <Link className="mcThread" prefetch={false} href={"/admin?tab=inquiries&thread="+t._id}>
 <Avatar person={t}/>
 <span className="mcSummary"><b>{t.name}</b><ThreadPreview key={t.at} thread={t}/></span>
 <span className="mcMeta"><time dateTime={t.at}>{day(t.at)===day(new Date().toISOString())?time(t.at):day(t.at).slice(0,6)}</time>{t.unread>0&&<i aria-label={t.unread+" unread"}>{t.unread}</i>}</span>
 </Link></div>)}
 </div></div>;
 return <div className={staff?"mc mcStaff":"mc"}>
 <div className="mcRoom">
 {!staff?<div className="mcHead mcTitle">
  <h1>My Inquiries</h1>
  <Link className="mcAction" href="/custom">Custom order</Link>
 </div>:<div className="mcHead">
 <Link className="mcBack" href="/admin?tab=inquiries" replace aria-label="Back to inquiries"><ArrowLeft/></Link>
 <Avatar person={active}/><div><strong>{active?.name??(data?"Conversation unavailable":"Loading…")}</strong></div>
 <button className="mcAction" disabled={busy} onClick={()=>setQuote(null)}><FileText size={16}/>New quote</button>
 </div>}
 <div ref={scroll} className="mcHistory" role="log" aria-label="Messages">
 {error&&<button className="mcAction" onClick={()=>refresh()}>Reconnect</button>}
 {data?.more&&rows.length>0&&<button className="mcAction" disabled={older} onClick={()=>{setOlder(true);void refresh(Date.parse(rows[0].events.at)+"."+rows[0]._id+"."+rows[0].part).finally(()=>setOlder(false))}}>Earlier messages</button>}
 {!data&&!error&&<div className="mcStart">Loading messages…</div>}
 {data&&!typing&&!rows.length&&<div className="mcStart"><Gem size={36}/>How can we help?</div>}
 {rows.map((m,i)=>{
  const ev=m.events,mine=staff===ev.shop;
  const photo="/api/inquiries/"+m._id,src=productPhotoUrl(m.imageUrl);
  const expired=ev.expires&&Date.parse(ev.expires)<=Date.now();
  const read=data?.seen&&ev.at<=data.seen,delivered=read||data?.delivered&&ev.at<=data.delivered;
  return <div key={m._id+ev.at+m.part}>
  {(!i||day(ev.at)!==day(rows[i-1].events.at))&&<div className="mcDay">{day(ev.at)}</div>}
  <div className={"mcBubble "+(mine?"mcMine ":"")+(ev.total?"mcOffer":"")}>
  {m.orderNumber&&<Link href={staff?"/admin?tab=orders&order="+m.orderNumber:"/orders?order="+m.orderNumber}>Order {m.orderNumber}</Link>}
  {m.kind==="Custom"&&(!ev.accepted||ev.total)&&<><small>{ev.total?"Custom quote":"Design request"}</small>
  <strong>{m.name}</strong><div>{[m.sku,m.purity+" Gold",m.weight+" g"].filter(Boolean).join(" · ")}</div></>}
  {src&&!ev.shop&&!ev.accepted&&<a href={src} target="_blank" rel="noreferrer"><img src={src.replace("/image/upload/","/image/upload/f_auto,q_auto,w_360,c_limit/")} loading="lazy" alt="Original design"/></a>}
  {ev.photo&&<><a href={photo} target="_blank" rel="noreferrer"><img loading="lazy" src={photo+"?thumb=1"} alt="Attached image"/></a>
  {staff&&<button className="mcLink" disabled={busy} onClick={()=>submit(params({op:"hold",id:m._id,hold:String(!ev.hold)}))}>{ev.hold?"Release image hold":"Keep for dispute"}</button>}</>}
  {ev.expired&&<span><ImageOff size={15}/> Image expired</span>}
  {ev.text&&<p dir="auto">{messageParts(ev.text).map(({text,href},index)=>
    href ? <a key={index} className="mcUrl" href={href} target="_blank" rel="noopener noreferrer ugc" dir="ltr">{text}</a> : text
  )}</p>}
  {ev.total&&<><dl>{[["Gold",ev.total-(ev.charges||0)-(ev.extras||0)],["Making",ev.charges||0],["Extras",ev.extras||0],["Total",ev.total]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{money(Number(v))}</dd></div>)}</dl>
  {ev.replaced?<small>Replaced</small>:ev.accepted?null:<>
  {ev.expires&&<small>{expired?"Expired":"Valid until "+new Date(ev.expires).toLocaleString("en-GB")}</small>}
  {!staff&&!expired&&<Link className="mcAction" href={"/checkout?quote="+m._id+"&version="+encodeURIComponent(ev.at)}>Accept & checkout</Link>}
  {!staff&&<button className="mcLink" disabled={busy} onClick={()=>{setDraft("Please revise the quote for "+m.name+" ("+money(ev.total!)+"): ");input.current?.focus()}}>Request changes</button>}
  </>}</>}
  {ev.accepted&&<Link href={staff?"/admin?tab=orders&order="+ev.accepted:"/orders?accepted="+ev.accepted}>View order</Link>}
  {staff&&m.kind==="Custom"&&!ev.replaced&&!ev.accepted&&!ev.quoteSent&&<button className="mcAction" disabled={busy} onClick={()=>setQuote(m)}>{ev.total?"Revise quote":"Create quote"}</button>}
  <time>{time(ev.at)} {mine&&<span title={read?"Seen":delivered?"Delivered":"Sent"}>{delivered?<CheckCheck size={16} color={read?"#bd8a2d":"currentColor"}/>:<Check size={15}/>}</span>}</time>
  </div></div>
 })}
 {typing&&<div className="mcTyping" role="status" aria-label={(staff?active?.name||"Customer":"Madni Jeweller")+" is typing"}>
  <span/><span/><span/>
 </div>}
 </div>
 <form className="mcComposer" onSubmit={send}>
 {reference&&<div className="mcPreview">Order {reference}<button type="button" disabled={busy} aria-label="Remove order" onClick={()=>setReference(undefined)}><X/></button></div>}
 {preview&&<div className="mcPreview"><img src={preview} alt="Preview"/><div>Available for 30 days<small className="uploadHint">{uploadHint("chat")}</small></div><button type="button" disabled={busy} aria-label="Remove image" onClick={()=>setFile(undefined)}><X/></button></div>}
 <input type="file" hidden ref={upload} accept={imageTypes} onChange={async e=>{
  const selected=e.target.files?.[0];e.target.value="";if(!selected||lock.current)return;
  setBusy(true);lock.current=true;
  try{setFile(await compress(selected));request.current=""}catch(err){toast(err instanceof Error?err.message:"Invalid image",true)}finally{setBusy(false);lock.current=false}
 }}/>
 <button type="button" aria-label="Attach image" title={uploadHint("chat")} disabled={busy} onClick={()=>upload.current?.click()}><Paperclip/></button>
 <textarea rows={1} maxLength={2000} value={draft} disabled={busy} aria-label="Message" placeholder="Type a message…" onChange={e=>{
  setDraft(e.target.value);request.current="";
  if(e.target.value.trim()&&Date.now()-lastTyped.current>2600){lastTyped.current=Date.now();void sendChat(params({op:"typing",customer})).catch(()=>{})}
 }} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/>
 <button className="mcSend" disabled={busy||(!draft.trim()&&!file)} aria-label="Send message">{busy?"…":<Send size={20}/>}</button>
 </form></div>
 {quote!==undefined&&<QuoteEditor item={quote} rate={rate} close={()=>setQuote(undefined)} busy={busy} submit={submit}/>}
 </div>
}

function QuoteEditor({item,rate,close,busy,submit}:{item:Message|null;rate?:number;close:()=>void;busy:boolean;submit:(form:FormData)=>Promise<void>}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [gold,setGold]=useState(item?.events.rate??rate??0),[making,setMaking]=useState(item?.events.charges??0),[extra,setExtra]=useState(item?.events.extras??0);
 const [weight,setWeight]=useState(item?.weight||0),[purity,setPurity]=useState(item?.purity||"22K");
 useEffect(()=>{dialog.current?.showModal()},[]);
 return <dialog className="mcQuote" ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <form onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget))}}>
 <h2>{item?.name||"New quote"}</h2>
 <input type="hidden" name="op" value="quote"/>
 {item?<><input type="hidden" name="id" value={item._id}/><input type="hidden" name="version" value={item.events.total?item.events.at:""}/><strong>{purity} Gold · {weight} g</strong></>:
 <><label>Design<input name="name" maxLength={120} required/></label>
 <label>Purity<select name="purity" value={purity} onChange={e=>setPurity(e.target.value)}>{["24K","22K","21K","18K","14K"].map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Weight (g)<input type="number" name="weight" min=".001" max="10000" step=".001" required onChange={e=>setWeight(+e.target.value)}/></label></>}
 <label>24K / tola<input name="rate" type="number" min={1} required max={1e9} defaultValue={gold||""} onChange={e=>setGold(+e.target.value)}/></label>
 <label>Making<input name="charges" type="number" min={0} max={1e9} placeholder="0" defaultValue={making||""} onChange={e=>setMaking(+e.target.value)}/></label>
 <label>Extras<input name="extras" type="number" min={0} max={1e9} placeholder="0" defaultValue={extra||""} onChange={e=>setExtra(+e.target.value)}/></label>
 <label>Valid for (hours)<input name="hours" type="number" required min={1} max={168} defaultValue={24}/></label>
 <label>Notes<textarea name="response" rows={2} maxLength={2000} defaultValue={item?.events.shop?item.events.text:""}/></label>
 <strong>Total · {money(Math.round(gold*parseInt(purity)/24*weight/11.664)+making+extra)}</strong>
 <button data-action="secondary" type="button" disabled={busy} onClick={close}>Cancel</button><button className="mcAction" disabled={busy}>{busy?"Sending…":"Send quote"}</button>
 </form></dialog>
}
