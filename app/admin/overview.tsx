import { perTola, type GoldRates } from "../../lib/gold";
import { useRef, useState } from "react";
import Link from "next/link";
import { Info, Pencil } from "lucide-react";
import {
  Data,
  day,
  money,
  numberOf,
  payment,
  Metrics,
  Table,
  Tag,
} from "./shared";
import { staffAction } from "./actions";

const karats = [22,21,18];
function RateRows({rates,preview=false}:{rates?:GoldRates;preview?:boolean}){
  return <>{(preview?karats:[24,...karats]).map(k=>
    <div className="rate" key={k}>
      {k}K Gold <strong>{rates?.value?money(perTola(rates,k+"K")):"—"}</strong>
    </div>
  )}</>;
}

function GoldRateEditor({rates,saving}:{rates?:GoldRates;saving:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [draft,setDraft]=useState("");
  const [auto,setAuto]=useState(true);
  const [manual,setManual]=useState<Record<number,string>>({});
  const [help,setHelp]=useState(false);
  const value=Number(draft);
  const validPrice=(v:number)=>Number.isSafeInteger(v)&&v>=1&&v<=1e9;
  const valid=validPrice(value)&&(auto||karats.every(k=>validPrice(Number(manual[k]))));
  const unchanged=rates && rates.value===value && auto===(rates.automatic!==false)
    && (auto||karats.every(k=>Number(manual[k])===perTola(rates,k+"K")));
  function open(){
    setDraft(rates?.value?.toString()??"");
    setAuto(rates?.automatic!==false);
    setManual(rates?.automatic===false?Object.fromEntries(karats.map(k=>[k,String(perTola(rates,k+"K"))])):{});
    setHelp(false);
    dialog.current?.showModal();
  }
  return <>
    <button type="button" className="goldBtn" disabled={saving} aria-haspopup="dialog" onClick={open}>
      <Pencil/> Update Gold Rate
    </button>
    <dialog ref={dialog} className="staffDialog goldRateDialog" aria-labelledby="goldTitle"
      onCancel={e=>{if(saving)e.preventDefault()}}>
      <form data-panel-save className="goldRateForm" action={staffAction} aria-busy={saving}>
        <h2 id="goldTitle">Update gold rate</h2>
        <input type="hidden" name="action" value="rate"/>
        <input type="hidden" name="mode" value={auto?"auto":"manual"}/>
        <div className="rateEntry">
          <div className="rateHeading">
            <label htmlFor="gold24">24K gold per tola (PKR)</label>
            <button type="button" aria-label="How rates are calculated" aria-expanded={help}
              aria-controls="goldHelp" onClick={()=>setHelp(!help)}><Info size={18}/></button>
          </div>
          <small id="goldHelp" hidden={!help}>Multiply the 24K rate by 22, 21 or 18 and divide by 24. Each rate is rounded to the nearest rupee. For example, 22K = 24K rate × 22 ÷ 24.</small>
          <input id="gold24" type="number" inputMode="numeric" name="rate" value={draft}
            onChange={e=>setDraft(e.target.value)} min="1" max="1000000000" step="1" required readOnly={saving}/>
        </div>
        <label className="toggle">Auto-calculate other rates
          <input type="checkbox" role="switch" checked={auto} disabled={saving} onChange={e=>{
            if(!e.target.checked && !Object.keys(manual).length && validPrice(value))
              setManual(Object.fromEntries(karats.map(k=>[k,String(perTola({value},k+"K"))])));
            setAuto(e.target.checked);
          }}/>
        </label>
        {auto?<div aria-live="polite" aria-atomic="true"><RateRows preview rates={valid?{value}:undefined}/></div>
          :karats.map(k=><label key={k}>{k}K gold per tola (PKR)
            <input type="number" inputMode="numeric" name={"rate"+k} value={manual[k]??""}
              onChange={e=>setManual({...manual,[k]:e.target.value})} min="1" max="1000000000" required readOnly={saving}/>
          </label>)}
        <p>Saving recalculates prices for all products with automatic pricing.</p>
        <div className="tools">
          <button data-action="secondary" type="button" disabled={saving} onClick={()=>dialog.current?.close()}>Cancel</button>
          <button className="primary" disabled={saving||!valid||unchanged}>{saving?"Saving…":"Save rate"}</button>
        </div>
      </form>
    </dialog>
  </>;
}

export function Dashboard({ data: d, days, saving }: { data: Data; days: number; saving: boolean }) {
  const now = d.reportTime ?? Date.now();
  const bars = Array.from({ length: days }, (_, i) => {
    const t = now - (days - i - 1) * 86400000;
    return {
      label: new Date(t).toLocaleDateString("en-GB", {
        timeZone: "Asia/Karachi",
        ...(days === 7 ? { weekday: "short" } : { day: "numeric" }),
      }),
      amount: d.sales.find((s) => s._id === day(t))?.total ?? 0,
    };
  });
  const max = Math.max(1, ...bars.map((b) => b.amount));
  return (
    <>
      <Metrics
        rows={[
          ["Today’s sales", money(bars.at(-1)?.amount), "Verified today · Net of refunds"],
          [
            "New orders",
            d.today,
            d.pending + " need processing",
          ],
          [
            "Pending payments",
            d.outstanding.count,
            money(d.outstanding.amount) + " to verify",
          ],
          ["Cancelled orders", d.cancelled, "All time"],
        ]}
      />
      <div className="mjGrid dashboardGrid">
        <div className="salesColumn">
        <section className="box">
          <h2>Sales overview</h2>
          <p>Revenue for the last {days} days (PKR)</p>
          <div className="bars" data-days={days}>
            {bars.map((b, i) => (
              <div key={i} title={money(b.amount)}>
                {days === 7 && <span>{money(b.amount)}</span>}
                <div
                  style={{
                    height: Math.max(1, (135 * b.amount) / max),
                    background: b.amount === max ? "var(--green)" : "#dac18b",
                  }}
                />
                <div className="barDate">
                  {days < 20 || i % 3 === 0 ? b.label : null}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="box">
          <Link className="view" href="/admin?tab=orders">
            View all
          </Link>
          <h2>Recent orders</h2>
          <p>Latest customer orders</p>
          <Table columns={["Order", "Customer", "Total", "Payment", "Status"]}>
            {d.orders.slice(0, 5).map((o) => (
              <tr key={o._id}>
                <td data-label="Order">
                  <Link href={"/admin?tab=orders&order=" + o._id}>
                    {numberOf(o)}
                  </Link>
                </td>
                <td data-label="Customer">{o.customer?.name}</td>
                <td data-label="Total">{money(o.total)}</td>
                <td data-label="Payment">
                  <Tag value={payment(o)} />
                </td>
                <td data-label="Status">
                  <Tag value={o.status} />
                </td>
              </tr>
            ))}
          </Table>
          {!d.orders.length && <p>No orders yet.</p>}
        </section>
        </div>
        <section className="box">
          <h2>Today’s gold rate</h2>
          <p>
            Per tola ·{" "}
            {d.rate
              ? "Updated " +
                new Date(d.rate.updatedAt).toLocaleString("en-GB", {
                  timeZone: "Asia/Karachi",
                })
              : "Set your shop rate"}
          </p>
          <RateRows rates={d.rate}/>
          <GoldRateEditor key={d.reportTime} rates={d.rate} saving={saving}/>
        </section>
      </div>
    </>
  );
}
