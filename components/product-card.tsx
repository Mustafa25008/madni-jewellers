"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { type Product, isProduct } from "../lib/catalog";
import { ProductImage } from "./product-image";

export function money(price?: number) {
  return price === undefined
    ? "Price on request"
    : "Rs. " + price.toLocaleString("en-US");
}

export function readList(key: string): Product[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(data)
      ? data.filter(isProduct).map((item: Product) => ({
          ...item,
          quantity: Math.min(
            10,
            Math.max(1, Math.floor(Number(item.quantity) || 1)),
          ),
        }))
      : [];
  } catch {
    return [];
  }
}

export function Purchase({ product }: { product: Product }) {
  const router = useRouter();
  const [opening, navigate] = useTransition();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  function add(checkout: boolean) {
    const others = readList("bag").filter((item) => item.slug !== product.slug);
    localStorage.setItem(
      "bag",
      JSON.stringify([...others, { ...product, quantity }]),
    );
    window.dispatchEvent(new Event("list-change"));
    setAdded(true);
    if (checkout) navigate(() => router.push("/checkout"));
  }
  return (
    <>
      <div className="actions">
        <select
          disabled={opening}
          aria-label="Quantity"
          value={quantity}
          onChange={(event) => {
            setQuantity(Number(event.target.value));
            setAdded(false);
          }}
        >
          {Array.from(
            { length: 10 },
            (_, index) => (
              <option key={index}>{index + 1}</option>
            ),
          )}
        </select>
        <button disabled={opening || added} className="button" onClick={() => add(false)}>
          {added ? "Added to bag" : "Add to bag"}
        </button>
        <button disabled={opening} className="button outline" onClick={() => add(true)}>
          {opening ? "Opening checkout…" : "Buy now"}
        </button>
        <ListButton product={product} />
      </div>
      {product.allowCod && <p>Cash on delivery available for this piece.</p>}
      <p>You’ll be asked to log in or sign up when you check out.</p>
    </>
  );
}

export function ListButton({ product }: { product: Product }) {
  const key = "saved";
  const [active, setActive] = useState(false);
  useEffect(() => {
    setActive(readList(key).some((item) => item.slug === product.slug));
  }, [key, product.slug]);
  function toggle() {
    const others = readList(key).filter((item) => item.slug !== product.slug);
    localStorage.setItem(
      key,
      JSON.stringify(active ? others : [...others, product]),
    );
    setActive(!active);
    window.dispatchEvent(new Event("list-change"));
  }
  return (
    <button
      className="heart"
      aria-pressed={active}
      aria-label={"Save " + product.name}
      onClick={toggle}
    >
      <img src="/icons/Heart.svg" alt="" />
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
    return (
      <p role="status">
        The catalog is temporarily unavailable. Please try again later.
      </p>
    );
  return (
    <>
      {preview && (
        <p className="notice">Design preview · Sample products and prices</p>
      )}
      {!items.length && <p>No pieces match your selection.</p>}
      <div className="grid">
        {items.map((item, index) => (
          <article
            className={`piece tone${[0, 1, 3, 2, 4][index % 5]}`}
            key={item.slug}
          >
            <Link href={`/catalog/${item.slug}`}>
              <ProductImage product={item} width={640} />
              <small>
                {item.category}
                {item.arrival ? " · New arrival" : ""}
              </small>
              <h3>{item.name}</h3>
              <div>{item.material}</div>
              <strong>{money(item.price)}</strong>
            </Link>
            <ListButton product={item} />
          </article>
        ))}
      </div>
    </>
  );
}
