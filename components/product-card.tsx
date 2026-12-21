"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoginPrompt, Stepper } from "./store-controls";
import { Heart, ShoppingBag } from "lucide-react";
import { useShopping } from "./shopping-provider";
import { money } from "../lib/bag";
export { money };
import { type Product } from "../lib/catalog";
import { ProductImage } from "./product-image";

function CartAction({ inCart, disabled, onAdd }: {
  inCart: boolean; disabled: boolean; onAdd: () => void;
}) {
  return inCart ? (
          <Link href="/cart" className="button">
            <ShoppingBag size={17} /> View Cart
          </Link>
        ) : (
          <button disabled={disabled} className="button" onClick={onAdd}>
            <ShoppingBag size={17} /> Add to Cart
          </button>
        );
}

function QuickCart({ product }: { product: Product }) {
  const { cart, ready, isPending, change } = useShopping();
  return (
    <CartAction
      inCart={cart.some(item => item.slug === product.slug)}
      disabled={!ready || isPending("cart", product.slug)}
      onAdd={() => void change({
        kind: "cart", cart: [{ ...product, quantity: 1 }], notice: "Added to cart.",
      })}
    />
  );
}

export function Purchase({ product, signedIn }: { product: Product; signedIn: boolean }) {
  const [prompt, setPrompt] = useState(false);
  const router = useRouter();
  const [opening, navigate] = useTransition();
  const [draft, setDraft] = useState(1);
  const { cart, ready, isPending, change } = useShopping();
  const busy = isPending("cart", product.slug);
  const cartQuantity = cart.find((i) => i.slug === product.slug)?.quantity ?? 0;
  async function saveQuantity(quantity: number) {
    const ok = await change({ kind: "cart", notice: cartQuantity?"Quantity updated.":"Added to cart.", cart: [{ ...product, quantity }] });
    if (ok) setDraft(1);
    return ok;
  }
  async function add(checkout: boolean) {
    if (!cartQuantity && !(await saveQuantity(draft))) return;
    if (checkout && !signedIn) setPrompt(true);
    else if (checkout) navigate(() => router.push("/checkout"));
  }
  return (
    <>
      <div className="buyRow">
        <Stepper
          disabled={opening || !ready || busy}
          quantity={cartQuantity || draft}
          set={cartQuantity ? saveQuantity : setDraft}
        />
        <CartAction inCart={!!cartQuantity} disabled={opening || !ready || busy} onAdd={() => add(false)} />
        <ListButton product={product} />
      </div>
      <button
        disabled={opening || !ready || busy}
        className="button outline wide"
        onClick={() => add(true)}
      >
        {opening ? "Opening checkout…" : "Buy Now"}
      </button>
      <Link className="button customDesign wide" href={"/custom?product="+product.slug}>Customise this design</Link>
      {prompt && <LoginPrompt close={() => setPrompt(false)} />}
      {!signedIn && (
        <p className="guestNote">
          Browsing is open to everyone. Sign in or create an account at checkout.
        </p>
      )}
    </>
  );
}

export function ListButton({ product }: { product: Product }) {
  const { favourites, ready, isPending, change } = useShopping();
  const active = favourites.includes(product.slug);
  function toggle() {
    void change({ kind: "favourite", item: product, active: !active });
  }
  return (
    <button
      disabled={!ready || isPending("favourite", product.slug)}
      className="heart"
      aria-pressed={active}
      aria-label={product.name + " in favourites"}
      onClick={toggle}
    >
      {active ? <Heart size={18} fill="currentColor" aria-hidden="true" /> : <img src="/icons/Heart.svg" alt="" />}
    </button>
  );
}

export function ProductGrid({
  items,
  preview,
  unavailable,
}: {
  items: Product[];
  preview: boolean;
  unavailable: boolean;
}) {
  if (unavailable)
    return <p role="status">The catalog is temporarily unavailable. Please try again later.</p>;
  return (
    <>
      {preview && <p className="notice">Design preview · Sample products and prices</p>}
      {!items.length && <p>No pieces match your selection.</p>}
      <div className="grid">
        {items.map((item, index) => (
          <article className={`piece tone${[0, 1, 3, 2, 4][index % 5]}`} key={item.slug}>
            <Link className="pieceLink" href={`/catalog/${item.slug}`}>
              <ProductImage product={item} width={640} />
              <small>{item.category}</small>
              <h3>{item.name}</h3>
            </Link>
            <div className="pieceFooter">
              <div>{item.material}<strong>{money(item.price)}</strong></div>
              {!preview && !!item.price && <QuickCart product={item} />}
            </div>
            {(item.arrival || item.featured) && (
              <span className="pieceBadge">{item.arrival ? "New" : "Featured"}</span>
            )}
            <ListButton product={item} />
          </article>
        ))}
      </div>
    </>
  );
}
