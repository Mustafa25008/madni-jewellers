"use client";

import {useEffect,useId,useRef,type ReactNode} from "react";
import {X} from "lucide-react";

export function RecordDialog({name,icon,close,children}:{
  name:string; icon:ReactNode; close:()=>void; children:ReactNode;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useId();
  useEffect(()=>{dialog.current?.showModal()},[]);
  return <dialog className="staffDialog customerDetails" ref={dialog}
    aria-labelledby={title} onClose={close}>
    <div className="customerIdentity">
      {icon}
      <h2 id={title}>{name}</h2>
      <button type="button" className="square" aria-label="Close details"
        onClick={()=>dialog.current?.close()}><X/></button>
    </div>
    {children}
  </dialog>;
}
