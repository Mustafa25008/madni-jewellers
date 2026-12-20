"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "./feedback";
import { currentBag } from "../app/actions";
import { useShopping } from "./shopping-provider";
import { isProduct, type Product } from "../lib/catalog";

export function Reorder({ items }: { items: Product[] }) {
  const { change, ready, busy: saving } = useShopping();
  const router = useRouter();
  const [busy, set] = useState(false),
    [error, warn] = useState(false);
  async function add() {
    if (busy) return;
    set(true);
    warn(false);
    try {
      const latest = await currentBag(items.map((i) => i.slug));
      if (!Array.isArray(latest) || latest.length !== items.length || !latest.every(isProduct))
        throw Error();
      const lines = latest.map((p) => ({
        ...p,
        quantity: items.find((i) => i.slug === p.slug)?.quantity ?? 1,
      }));
      if (!(await change({ kind: "cart", notice:"Order items added to cart.", cart: lines }))) throw Error();
      router.push("/cart");
    } catch {
      toast("Could not reorder these items.",true);
      warn(true);
      set(false);
    }
  }
  return (
    <>
      <button disabled={busy || saving || !ready} onClick={add} className="sandBtn">
        {busy ? "Checking…" : "Reorder"}
      </button>
      {error && <p role="alert">Some pieces are unavailable. Please check the shop.</p>}
    </>
  );
}
export function Invoice() {
  return (
    <button className="button outline" onClick={() => window.print()}>
      Print / Save Invoice
    </button>
  );
}
