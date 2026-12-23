"use client";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {Pencil,Search,Trash2,Camera,Eye,Tags} from "lucide-react";
import {RecordDialog} from "./record-dialog";
import {ProductImage} from "../../components/product-image";
import {checkImage,imageTypes,uploadHint} from "../../lib/images";
import {toast} from "../../components/feedback";
import {Table,type Data} from "./shared";
import {saveCategory} from "./actions";

type Rows=NonNullable<Data["categories"]>;
type Row=Rows[number];

function Cover({row,large=false}:{row:Row;large?:boolean}){
  const imageUrl=row.imageUrl||row.fallbackUrl;
  return imageUrl?<ProductImage product={{name:row.name,imageUrl}} width={large?384:128} sizes={large?"220px":"44px"}/>
    :<div className="product-image"><img src="/icons/Gem2.svg" alt=""/></div>;
}

export function Categories({rows,adding,close}:{rows:Rows;adding:boolean;close:()=>void}){
  const [query,search]=useState("");
  const [selected,select]=useState<Row>();
  const [viewing,view]=useState<Row>();
  const [deleting,remove]=useState(false);
  const filtered=rows.filter(c=>c.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="filters"><label><Search/><input type="search" placeholder="Search categories..." aria-label="Search categories"
      value={query} onChange={e=>search(e.target.value)}/></label></div>
    <Table columns={["Category","Products","Actions"]}>
      {filtered.map(row=><tr key={row.id}>
        <td><div className="line categoryName"><Cover row={row}/><div>{row.name}</div></div></td>
        <td>{row.count}</td>
        <td><div className="tools">
          <button type="button" className="square" title="View category" aria-label={"View "+row.name}
            aria-haspopup="dialog" onClick={()=>view(row)}><Eye/></button>
          <button className="square" title="Edit category" aria-label={"Edit "+row.name} onClick={()=>select(row)}><Pencil/></button>
          <button className="square danger" title="Delete category" aria-label={"Delete "+row.name}
            onClick={()=>{if(row.count)return toast("Move products to another category before deleting this one.",true);remove(true);select(row)}}><Trash2/></button>
        </div></td>
      </tr>)}
    </Table>
    {!filtered.length && <p>{query?"No matching categories.":"Add your first category."}</p>}
    {viewing&&<RecordDialog name={viewing.name} close={()=>view(undefined)} icon={<b className="avatar"><Tags/></b>}>
      <div className="categoryPreview"><Cover row={viewing} large/></div>
      <dl>
        <dt>Store image</dt><dd>{viewing.imageUrl?"Category photo":viewing.fallbackUrl?"Product photo":"Placeholder"}</dd>
        <dt>Total products</dt><dd>{viewing.count}</dd>
      </dl>
    </RecordDialog>}
    {(adding||selected)&&<CategoryDialog row={selected} deleting={deleting} close={()=>{close();select(undefined);remove(false)}}/>}
  </>;
}

function CategoryDialog({row,deleting,close}:{row?:Row;deleting:boolean;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const lock=useRef(false);
  const [busy,pending]=useState(false);
  const [preview,show]=useState("");
  const [checking,validate]=useState(false);
  useEffect(()=>{dialog.current?.showModal()},[]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(lock.current||checking)return;
    const form=new FormData(e.currentTarget);
    if(!deleting && String(form.get("name")).trim().length<2)return toast("Enter at least two characters.",true,dialog.current);
    form.set("operation",deleting?"delete":row?"edit":"create");
    if(row){form.set("id",row.id);form.set("revision",String(row.revision))}
    lock.current=true;
    pending(true);
    try{
      const error=await saveCategory(form);
      if(error)return toast(error,true,dialog.current);
      dialog.current?.close();
      close();
      toast(deleting?"Category deleted.":row?"Category updated.":"Category added.");
    }catch{toast("Could not save. Please try again.",true,dialog.current)}
    finally{lock.current=false;pending(false)}
  }
  return <dialog className="staffDialog categoryDialog" aria-labelledby="categoryTitle" ref={dialog}
    onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <form onSubmit={submit}>
      <h2 id="categoryTitle">{deleting?"Delete category?":row?"Edit category":"Add category"}</h2>
      {deleting?<p>Remove <strong>{row?.name}</strong> and its photo from the store?</p>:<>
        <label>Category name <span className="requiredMark">*</span>
          <input name="name" required minLength={2} maxLength={60} defaultValue={row?.name} disabled={busy}/>
        </label>
        <label className="categoryPhoto">
          {preview?<img alt="Category preview" src={preview}/>:row?.imageUrl?<ProductImage product={row} width={128}/>:<Camera/>}
          <span>{preview||row?.imageUrl?"Change photo":"Choose photo"}{!row&&<span className="requiredMark"> *</span>}
            <small className="uploadHint">{uploadHint("category")}</small></span>
          <input name="image" type="file" accept={imageTypes} required={!row} disabled={busy||checking}
            onChange={async e=>{
              const input=e.currentTarget,file=input.files?.[0];
              show("");
              if(!file)return;
              validate(true);
              const error=await checkImage(file);
              validate(false);
              if(error){input.value="";return toast(error,true,dialog.current)}
              show(URL.createObjectURL(file));
            }}/>
        </label>
      </>}
      <div className="tools">
        <button data-action="secondary" type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className={deleting?"danger":"primary"} disabled={busy||checking}>
          {busy?(deleting?"Deleting…":"Saving…"):deleting?"Delete":row?"Save changes":"Add category"}
        </button>
      </div>
    </form>
  </dialog>
}
