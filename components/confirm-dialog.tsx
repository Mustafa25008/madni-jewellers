"use client";
import { useRef } from "react";
import { Trash2 } from "lucide-react";

export function ConfirmRemoval({label,title,description,onConfirm,disabled}:{
  label:string; title:string; description:string; onConfirm:()=>void; disabled:boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  return <>
    <button data-action="danger" type="button" disabled={disabled} onClick={()=>dialog.current?.showModal()}>{label}</button>
    <dialog ref={dialog} aria-label={title} className="removeDialog">
      <Trash2 aria-hidden="true"/>
      <h2>{title}</h2>
      <p>{description}</p>
      <div>
        <button data-action="secondary" type="button" autoFocus onClick={()=>dialog.current?.close()}>Cancel</button>
        <button data-action="destructive" type="button" disabled={disabled} onClick={()=>{dialog.current?.close();onConfirm()}}>Remove</button>
      </div>
    </dialog>
  </>
}
