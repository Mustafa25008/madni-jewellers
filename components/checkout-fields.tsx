"use client";

import { SubmitButton } from "./submission";
import { useEffect, useState } from "react";
import {mobilePattern} from "../lib/validation";
import { money, readList } from "./product-card";
import { useBag } from "./use-bag";
import {PaymentDestination,type ReceivingAccount} from "./receiving";

export function OrderConfirmation({ slugs }: { slugs: string[] }) {
  useEffect(() => {
    const key = "checkout:" + [...slugs].sort().join(",");
    if (sessionStorage.getItem(key)) {
      sessionStorage.removeItem(key);
      const remaining = readList("bag").filter(item => !slugs.includes(item.slug));
      localStorage.setItem("bag", JSON.stringify(remaining));
    }
  }, [slugs]);
  return <p role="status">Your order was submitted. You can follow its status here.</p>;
}

export function CheckoutFields({accounts}:{accounts:ReceivingAccount[]}) {
  const { items, message } = useBag();
  const cod = items.length > 0 && items.every(item => item.allowCod === true);
  const [selected, choose] = useState("");
  const method = selected || (cod ? "COD" : accounts[0]?.method ?? "");
  const chosen = accounts.find(a => a.method === method);
  const [id, setId] = useState("");
  useEffect(() => {
    if (!items.length) return;
    const bag = items;
    const key = "checkout:" + bag.map(item => item.slug).sort().join(",");
    const requestId = sessionStorage.getItem(key) ?? crypto.randomUUID();
    sessionStorage.setItem(key, requestId);
    setId(requestId);
  }, [items]);
  if (message) return <p role="status">{message}</p>;
  if (!items.length) return <p>Your bag is empty.</p>;
  if (items.some(item => !item.price)) return <p>Request a quote before ordering these pieces.</p>;
  if (!cod && !accounts.length) return <p>No payment method is available for this bag. Please contact the store.</p>;
  const total = items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0);
  return <>
    {items.map(item => <div key={item.slug}>
      <input type="hidden" name="slug" value={item.slug} />
      <input type="hidden" name="quantity" value={item.quantity ?? 1} />
      {item.name} × {item.quantity} · {money((item.price ?? 0) * (item.quantity ?? 1))}
    </div>)}
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="total" value={total} />
    <label>Delivery address<textarea name="address" required minLength={8} maxLength={500} autoComplete="street-address" /></label>
    <label>Phone<input type="tel" name="phone" autoComplete="tel" required pattern={mobilePattern} minLength={11} maxLength={18} title="03XXXXXXXXX or +923XXXXXXXXX" /></label>
    <label>Payment method<select name="method" value={method} onChange={e=>choose(e.target.value)}>
      {cod && <option value="COD">Cash on delivery</option>}
      {accounts.map(a=><option key={a.method}>{a.method}</option>)}
    </select></label>
    {chosen&&<><input type="hidden" name="receivingVersion" value={chosen.version}/>
    <PaymentDestination account={chosen}/>
    <p>Place your order before transferring. Check the details in My orders, then upload your receipt there.</p></>}
    <strong>Total · {money(total)}</strong>
    <SubmitButton disabled={!id} className="button" waiting="Placing order…">Place order</SubmitButton>
  </>;
}

