"use client";
import Link from "next/link";
import { useState } from "react";
import { Trash2, LockKeyhole } from "lucide-react";
import { useBag } from "./use-bag";
import { money } from "../lib/bag";
import { ProductImage } from "./product-image";
import { Totals } from "./store-summary";
import { LoginPrompt, Stepper } from "./store-controls";

export function Cart({ signedIn }: { signedIn: boolean }) {
  const { items, change: save, message, busy, isPending } = useBag();
  const [prompt, set] = useState(false);
  function change(slug: string, quantity: number) {
    const item = items.find((i) => i.slug === slug);
    if (item) void save({ kind: "cart", cart: [{ ...item, quantity }] });
  }
  return (
    <section className="container storePage">
      <div className="crumb">
        <Link href="/">Home</Link> › Shopping Cart
      </div>
      <h1>Shopping Cart</h1>
      {message ? (
        <p role="status">{message}</p>
      ) : !items.length ? (
        <div className="panel">
          <p>Your cart is empty.</p>
          <Link className="button" href="/catalog">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="split">
          <div className="panel cartItems">
            {items.length} {items.length === 1 ? "item" : "items"} in your cart
            {items.map((item) => (
              <div className="cartLine" key={item.slug}>
                <ProductImage product={item} width={256} sizes="110px" />
                <Link href={"/catalog/" + item.slug}>
                  {item.name}
                  <p>{[item.material, item.sku].filter(Boolean).join(" · ")}</p>
                </Link>
                <Stepper
                  disabled={isPending("cart", item.slug)}
                  quantity={item.quantity ?? 1}
                  set={(n) => change(item.slug, n)}
                />
                <strong>
                  {money(item.price === undefined ? undefined : item.price * (item.quantity ?? 1))}
                </strong>
                <button
                  className="plain"
                  disabled={isPending("cart", item.slug)}
                  aria-label={"Remove " + item.name}
                  onClick={() => change(item.slug, 0)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <div className="panel summary">
            <h2>Order Summary</h2>
            {items.every((i) => i.price) ? (
              <>
                <Totals total={items.reduce((s, i) => s + (i.price ?? 0) * (i.quantity ?? 1), 0)} />
                {busy ? (
                  <button disabled className="button wide">
                    Updating…
                  </button>
                ) : signedIn ? (
                  <Link className="button wide" href="/checkout">
                    Proceed to Checkout ›
                  </Link>
                ) : (
                  <button className="button wide" onClick={() => set(true)}>
                    Proceed to Checkout ›
                  </button>
                )}
              </>
            ) : (
              <p>Request a quote for unpriced items before checkout.</p>
            )}
            <Link className="continue" href="/catalog">
              Continue Shopping
            </Link>
            <p className="secure">
              <LockKeyhole size={15} />
              Secure checkout
            </p>
          </div>
        </div>
      )}
      {prompt && <LoginPrompt close={() => set(false)} />}
    </section>
  );
}
