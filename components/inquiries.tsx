import {OrderRefresh} from "./reorder";
import Link from "next/link";
import {randomUUID} from "node:crypto";
import {notFound} from "next/navigation";
import {getPiece} from "../lib/store";
import {backendGet} from "../lib/backend";
import {money} from "../lib/bag";
import {ProofInput} from "./proof-input";
import {SubmitButton} from "./submission";
import {ProductImage} from "./product-image";
import type {StoreOrder} from "./orders";
import {submitAccount} from "../app/actions";
import "./inquiries.css";

export type InquiryRow={_id:string;kind:string;message:string;orderNumber?:string;name?:string;sku?:string;imageUrl?:string;weight?:number;purity?:string;response?:string;total?:number;hasImage?:boolean;rate?:number;charges?:number;extras?:number;sentAt?:string;acceptedOrder?:string;createdAt:string}
export async function replies(token?:string,history=false):Promise<InquiryRow[]|null>{
 const res=await backendGet(history?"/api/account/inquiries?history=1":"/api/account/inquiries",undefined,token);
 return res?.ok?res.json():null;
}
export function Inbox({rows}:{rows:InquiryRow[]|null}){
 return <section className="container storePage studio">
 <OrderRefresh/>
 <div className="crumb"><Link href="/">Home</Link> › My Account › My Inquiries</div>
 <h1>My Inquiries</h1>
 {!rows?<p role="alert">Couldn’t load inquiries. Please try again.</p>:!rows.length?<p>No inquiries yet.</p>:rows.map(q=>{
 const custom=q.kind==="Custom";
 const status=q.acceptedOrder?"Order placed":!q.sentAt?"Awaiting reply":custom?"Quote ready":"Replied";
 const orderLink=q.acceptedOrder?"/orders?accepted="+q.acceptedOrder:q.orderNumber?"/orders?order="+q.orderNumber:null;
 return <article className="panel studioReply" key={q._id}>
 <div><small>{custom?"Custom design":"Support"} · {new Date(q.createdAt).toLocaleDateString("en-GB")}</small>
 <h2>{q.name||q.orderNumber||"Contact Us"}</h2>
 {custom&&<p>{q.sku} {q.purity} Gold · {q.weight} g</p>}
 {q.message&&<p>{q.message}</p>}
 {q.hasImage&&<a href={"/api/inquiries/"+q._id} target="_blank" rel="noreferrer">View reference</a>}
 {q.response&&<div className="shopReply"><strong>Madni Jeweller</strong><p>{q.response}</p></div>}
 {q.total&&<p>24K / tola {money(q.rate!)} · Making {money(q.charges!)} · Extras {money(q.extras!)}</p>}
 </div>
 <div><strong>{status}</strong>{q.total&&<h2>{money(q.total)}</h2>}
 {orderLink?<Link className="button outline" href={orderLink}>View order</Link>:q.total&&<Link className="button" href={"/checkout?quote="+q._id}>Review & accept</Link>}</div>
 </article>})}</section>
}
export async function InquiryPage({query,token,support}:{query:Record<string,string>;token?:string;support:boolean}){

 const product=!support&&query.product&&/^[a-z0-9-]+$/.test(query.product)?(await getPiece(query.product))?.product:undefined;
 if(query.product&&!product)notFound();
 let order:StoreOrder|undefined;
 if(support&&query.order){
 const result=await backendGet("/api/account/orders",undefined,token);
 if(!result?.ok)return <p className="container section">Couldn’t load order details.</p>
 order=(await result.json() as StoreOrder[]).find(o=>o.orderNumber===query.order);
 if(!order)notFound();
 }
 return <section className={order||product?"container storePage studio":"container storePage studio studioSingle"}>
 <h1>{order?"Contact support":product?"Customise this design":support?"Contact us":"Custom jewellery"}</h1>
 <div className="studioLayout">{(order||product)&&<aside className="panel">
 <small>{order?"Order "+order.orderNumber:"Selected design"}</small>
 {(order?.items??(product?[product]:[])).map(p=><div className="studioPiece" key={p.slug}><ProductImage product={p} width={128}/><div><strong>{p.name}</strong><p>{p.sku}</p>{p.purity} {p.weight&&" · "+p.weight+" g"}{order&&" · Qty "+(p.quantity||1)}</div></div>)}
 {order&&<p>{order.status} · {money(order.total)} · {order.method}</p>}
 </aside>}
 <form className="panel" action={submitAccount}>
 <input type="hidden" name="action" value="inquiries"/><input type="hidden" name="kind" value={support?"Support":"Custom"}/>
 <input type="hidden" name="requestId" value={randomUUID()}/>
 {order&&<input type="hidden" name="orderNumber" value={order.orderNumber}/>}
 {product&&<input type="hidden" name="slug" value={product.slug}/>}
 {!support&&<><div className="duo">
 <label>Gold purity<select name="purity" defaultValue={product?.purity||"22K"}>{["24K","22K","21K","18K","14K"].map(k=><option key={k} value={k}>{k} Gold</option>)}</select></label>
 <label>Weight (grams)<input name="weight" type="number" required step=".001" min=".001" max="10000" defaultValue={product?.weight} placeholder="e.g. 6.5"/></label></div>
 <label className="studioUpload">Reference image<ProofInput name="proof"/><span>JPEG, PNG or WebP · 10 MB</span></label></>}
 <label>{support?"Your question *":"Design details"}<textarea name="message" required={support} maxLength={2000} rows={5} placeholder={support?"How can we help?":"Size, stones or engraving…"}/></label>
 {query.error&&<p role="alert">{"Couldn’t send your request. Check your details and retry."}</p>}
 <SubmitButton className="button" waiting="Sending…">{support?"Send message":"Request quote"}</SubmitButton>
 </form></div></section>
}