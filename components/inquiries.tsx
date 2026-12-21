import {randomUUID} from "node:crypto";
import {notFound} from "next/navigation";
import {getPiece} from "../lib/store";
import {backendGet} from "../lib/backend";
import {ProofInput} from "./proof-input";
import {SubmitButton} from "./submission";
import {ProductImage} from "./product-image";
import {submitAccount} from "../app/actions";
import "./inquiries.css";

export type InquiryRow={_id:string;kind:string;message:string;orderNumber?:string;name?:string;sku?:string;imageUrl?:string;weight?:number;purity?:string;response?:string;total?:number;hasImage?:boolean;rate?:number;charges?:number;extras?:number;sentAt?:string;acceptedOrder?:string;createdAt:string}
export async function replies(token?:string,history=false):Promise<InquiryRow[]|null>{
 const res=await backendGet(history?"/api/account/inquiries?history=1":"/api/account/inquiries",undefined,token);
 return res?.ok?res.json():null;
}
export async function InquiryPage({query}:{query:Record<string,string>}){
 const product=query.product&&/^[a-z0-9-]+$/.test(query.product)?(await getPiece(query.product))?.product:undefined;
 if(query.product&&!product)notFound();
 return <section className={product?"container storePage studio":"container storePage studio studioSingle"}>
 <h1>{product?"Customise this design":"Custom jewellery"}</h1>
 <div className="studioLayout">{product&&<aside className="panel">
 <small>Selected design</small>
 <div className="studioPiece"><ProductImage product={product} width={128}/><div><strong>{product.name}</strong><p>{product.sku}</p>{product.purity} {product.weight&&" · "+product.weight+" g"}</div></div>
 </aside>}
 <form className="panel" action={submitAccount}>
 <input type="hidden" name="action" value="inquiries"/><input type="hidden" name="kind" value="Custom"/>
 <input type="hidden" name="requestId" value={randomUUID()}/>
 {product&&<input type="hidden" name="slug" value={product.slug}/>}
 <div className="duo">
 <label>Gold purity<select name="purity" defaultValue={product?.purity||"22K"}>{["24K","22K","21K","18K","14K"].map(k=><option key={k} value={k}>{k} Gold</option>)}</select></label>
 <label>Weight (grams)<input name="weight" type="number" required step=".001" min=".001" max="10000" defaultValue={product?.weight} placeholder="e.g. 6.5"/></label></div>
 <label className="studioUpload">Reference image<ProofInput name="proof"/><span>JPEG, PNG or WebP · 10 MB</span></label>
 <label>Design details<textarea name="message"  maxLength={2000} rows={5} placeholder="Size, stones or engraving…"/></label>
 {query.error&&<p role="alert">{"Couldn’t send your request. Check your details and retry."}</p>}
 <SubmitButton className="button" waiting="Sending…">Request quote</SubmitButton>
 </form></div></section>
}