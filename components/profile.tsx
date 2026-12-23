"use client";
import { useRef, useState, type FormEvent } from "react";
import { Camera, ShieldCheck, MapPin, UserRound, ChevronDown } from "lucide-react";
import type { Shopper } from "../lib/shopper";
import { namePattern, mobilePattern } from "../lib/validation";
import { saveProfile } from "../app/profile-actions";
import { checkImage, uploadHint } from "../lib/images";
import { toast } from "./feedback";
import { ConfirmRemoval } from "./confirm-dialog";
import { AddressFields } from "./address-fields";
import { PasswordInput } from "./password-input";
import "./profile.css";

const messages = {
  upload:"Photo updated.", remove:"Photo removed.", details:"Profile saved.",
  password:"Password updated. Other devices have been signed out."
};
type Task=keyof typeof messages;

export function Profile({user,panel=false}:{user:Shopper;panel?:boolean}){
  const [pending,setPending]=useState<Task|null>(null);
  const [dirty,setDirty]=useState(false);
  const [hasAddressInput,setHasAddressInput]=useState(false);
  const busy=useRef(false);
  const file=useRef<HTMLInputElement>(null);
  async function submit(task:Task,data=new FormData(),form?:HTMLFormElement){
    if(busy.current || (task==="details" && !dirty))return;
    const fail=(text:string)=>toast(text,true);
    if(task==="password"){
      if(data.get("password")!==data.get("confirm"))return fail("New passwords do not match.");
      if(data.get("password")===data.get("current"))return fail("Choose a different password.");
    }
    busy.current=true;
    setPending(task);
    data.set("task",task);
    try{
      const status=await saveProfile(data);
      if(status===204){
        if(task==="password")form?.reset();
        if(task==="details")setDirty(false);
        toast(messages[task]);
      }else fail(status===401?"Please sign in again.":status===429?"Too many attempts. Please try again later.":
        status===403&&task==="password"?"Your current password is incorrect.":status===400?
        task==="upload"?"Choose a JPEG, PNG or WebP up to 10 MB.":"Check your entries and try again.":"Could not save changes. Please try again.");
    }catch{fail("Could not save changes. Please try again.")}
    finally{busy.current=false;setPending(null)}
  }
  function handle(task:Task){
    return (e:FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      void submit(task,new FormData(e.currentTarget),e.currentTarget);
    };
  }
  function save(task:Task,title:string){
    return <button className="button" disabled={!!pending || (task==="details" && !dirty)}>{pending===task?"Saving…":title}</button>
  }
  return <div className="profilePage">
    {!panel&&<h1>My profile</h1>}
    <div className="profileHero">
      <div className="portrait">{user.avatar?<img className="userPhoto" src={"/api/avatar?v="+user.avatar} alt="Profile"/>:user.name.slice(0,1).toUpperCase()}</div>
      <div><h2>{user.name}</h2><p>{user.email}</p>
        <div className="profileButtons">
          <input ref={file} hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={!!pending} onChange={async e=>{
            const image=e.target.files?.[0];e.target.value="";
            if(!image)return;
            const error=await checkImage(image);
            if(error)return toast(error,true);
            const data=new FormData();data.set("image",image);void submit("upload",data);
          }}/>
          <button data-action="secondary" disabled={!!pending} onClick={()=>file.current?.click()}><Camera size={16}/>{pending==="upload"?"Uploading…":user.avatar?"Change photo":"Add photo"}</button>
          {user.avatar&&<ConfirmRemoval disabled={!!pending} label={pending==="remove"?"Removing…":"Remove"}
            title="Remove profile photo?" description="Your initials will appear instead. You can upload a new photo at any time."
            onConfirm={()=>void submit("remove")}/>}
        </div>
        <small className="uploadHint">{uploadHint("profile")}</small>

      </div>
    </div>
    <form key={JSON.stringify([user.name,user.phone,user.shipping])} className="panel" inert={pending==="details"} onSubmit={handle("details")} onChange={e=>{
      const fields=new FormData(e.currentTarget);
      setHasAddressInput(["address","city","province","postal"].some(key=>!!fields.get(key)));
      const saved={name:user.name,phone:user.phone??"",address:"",city:"",province:"",postal:"",...(panel?{}:user.shipping)};
      setDirty(Object.entries(saved).some(([key,value])=>String(fields.get(key)??"").trim()!==(value??"")));
    }}>
      <h2><UserRound/>Personal details</h2>
      <div className="duo">
        <label>Full name<input name="name" autoComplete="name" required maxLength={100} pattern={namePattern} defaultValue={user.name}/></label>
        <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength={18} pattern={mobilePattern} placeholder="03XXXXXXXXX" defaultValue={user.phone??""}/></label>
      </div>
      {!panel&&<><h2 className="deliveryHeading"><MapPin/>Delivery address</h2>
      <p>{user.shipping ? "Use this address at checkout or enter a different one for any order." : "Optional. Save an address for faster checkout."}</p>
      <AddressFields key={JSON.stringify(user.shipping)} value={user.shipping}
        required={!!user.shipping || hasAddressInput}/></>}
      <div className="profileButtons">{save("details","Save changes")}</div>
    </form>
    <details className="panel">
      <summary><ShieldCheck/>Change password<ChevronDown/></summary>
      <form onSubmit={handle("password")}>
        <p>Use at least 8 characters. Changing your password signs you out on other devices.</p>
        <input type="hidden" name="username" autoComplete="username" value={user.email}/>
        <label>Current password<PasswordInput required name="current" autoComplete="current-password" minLength={8} maxLength={128}/></label>
        <div className="duo">
          <label>New password<PasswordInput required name="password" autoComplete="new-password" minLength={8} maxLength={128}/></label>
          <label>Confirm new password<PasswordInput required name="confirm" autoComplete="new-password" minLength={8} maxLength={128}/></label>
        </div>
        <div className="profileButtons">{save("password","Update password")}</div>
      </form>
    </details>
  </div>
}
