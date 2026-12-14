"use client";

import Link from "next/link";
import { useBag } from "../../../components/use-bag";
import { money } from "../../../components/product-card";

export default function Cart() {
  const { items, setItems, message } = useBag();
  if (message) return <p className="container section" role="status">{message}</p>;
  function changeQuantity(slug: string, quantity: number) {
    const next = items.map(item => item.slug === slug ? { ...item, quantity } : item)
      .filter(item => item.quantity !== 0);
    localStorage.setItem("bag", JSON.stringify(next));
    window.dispatchEvent(new Event("list-change"));
    setItems(next);
  }
  return <section className="container section">
    <h1>Shopping bag</h1>
    {!items.length && <p>Your bag is empty.</p>}
    {items.map(item => <div className="panel row" key={item.slug}>
      <Link href={`/catalog/${item.slug}`}>{item.name}</Link>
      <select aria-label={`Quantity for ${item.name}`} value={item.quantity}
        onChange={event => changeQuantity(item.slug, Number(event.target.value))}>
        {Array.from({ length: 10 }, (_, index) => <option key={index}>{index + 1}</option>)}
      </select>
      <strong>{money(item.price === undefined ? undefined : item.price * (item.quantity ?? 1))}</strong>
      <button onClick={() => changeQuantity(item.slug, 0)}>Remove</button>
    </div>)}
    {items.length > 0 && <div className="row">
      <h3>Subtotal · {items.every(item => item.price !== undefined) ?
        money(items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0)) : "Price on request"}</h3>
      <Link className="button" href="/checkout">Proceed to checkout</Link>
    </div>}
    <Link href="/catalog">Continue shopping</Link>
  </section>;
}
