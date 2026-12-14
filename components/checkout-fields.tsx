"use client";

import { useEffect, useState } from "react";
import {mobilePattern} from "../lib/validation";
import { money, readList } from "./product-card";
import type { Product } from "../lib/catalog";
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
  const [method,choose]=useState("COD");
  const chosen=accounts.find(a=>a.method===method);
  const [items, setItems] = useState<Product[]>([]);
  const [id, setId] = useState("");
  useEffect(() => {
    const bag = readList("bag");
    setItems(bag);
    const key = "checkout:" + bag.map(item => item.slug).sort().join(",");
    const requestId = sessionStorage.getItem(key) ?? crypto.randomUUID();
    sessionStorage.setItem(key, requestId);
    setId(requestId);
  }, []);
  if (!items.length) return <p>Your bag is empty.</p>;
  if (items.some(item => !item.price)) return <p>Request a quote before ordering these pieces.</p>;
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
      <option value="COD">Cash on delivery</option>
      {accounts.map(a=><option key={a.method}>{a.method}</option>)}
    </select></label>
    {chosen&&<><input type="hidden" name="receivingVersion" value={chosen.version}/>
    <PaymentDestination account={chosen}/>
    <p>Place your order before transferring. Check the details in My orders, then upload your receipt there.</p></>}
    <strong>Total · {money(total)}</strong>
    <button className="button">Place order</button>
  </>;
}

