"use client";
import {useState} from "react";
import {type Data,money} from "./shared";
import {replyInquiry} from "../actions";
import {SubmitButton} from "../../components/submission";
import {productPhotoUrl} from "../../components/product-image";
import "./inquiry-card.css";

export function InquiryCard({q,rate}:{q:Data["inquiries"][number];rate?:number}){
 const custom=q.kind==="Custom";
 const [gold,setGold]=useState(rate||0),[making,setMaking]=useState(0),[extras,setExtras]=useState(0);
 const metal=Math.round(gold*parseInt(q.purity||"0")/24*(q.weight||0)/11.664);
 const photos=[productPhotoUrl(q.imageUrl),q.hasImage?"/api/inquiries/"+q._id:null];
 return <section className="box inquiryCard">
 <div>
 <small>{custom?"Custom order":"Support"} · {new Date(q.createdAt).toLocaleDateString("en-GB")}</small>
 <h2>{q.customer?.name}</h2><p>{q.customer?.email}</p>
 {q.orderNumber&&<strong>{q.orderNumber}</strong>}
 {custom&&<><strong>{q.name} {q.sku}</strong><p>{q.purity} Gold · {q.weight} g</p>
 {photos.map((url,i)=>url&&<a key={url} target="_blank" rel="noreferrer" href={url}><img loading="lazy" alt={i?"Reference":"Original"} src={url}/></a>)}</>}
 <p>{q.message}</p></div>
 {q.sentAt?<div><small>{q.acceptedOrder?"Accepted":custom?"Quote sent":"Replied"}</small>
 {q.total&&<h2>{money(q.total)}</h2>}<p>{q.response}</p>{q.acceptedOrder&&<a href={"/admin?tab=orders&order="+q.acceptedOrder}>View order</a>}</div>:
 <form action={replyInquiry}>
 <input type="hidden" name="id" value={q._id}/>
 {custom&&<><div className="quoteInputs">
 <label>24K / tola<input type="number" name="rate" required min={1} max={1000000000} defaultValue={rate} onChange={e=>setGold(+e.target.value)}/></label>
 <label>Making<input type="number" name="charges" min={0} max={1000000000} placeholder="0" onChange={e=>setMaking(+e.target.value)}/></label>
 <label>Extras<input type="number" name="extras" min={0} max={1000000000} placeholder="0" onChange={e=>setExtras(+e.target.value)}/></label>
 </div><div className="quoteTotal"><span>Gold {money(metal)}</span><strong>Total {money(metal+making+extras)}</strong></div></>}
 <label>{custom?"Quote notes":"Reply"}<textarea name="response" required={!custom} maxLength={2000} rows={3}/></label>
 <SubmitButton className="primary" waiting="Sending…">{custom?"Send quote":"Send reply"}</SubmitButton>
 </form>}
 </section>
}