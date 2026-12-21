import { useEffect, useState } from "react";
import { currentBag } from "../app/actions";
import { isProduct, type Product } from "../lib/catalog";
import { useShopping } from "./shopping-provider";

export function useBag() {
  const { cart, account, ready, busy, isPending, change, revision } = useShopping();
  const [available, set] = useState<Product[]>([]);
  const [status, message] = useState("Checking your bag…");
  useEffect(() => {
    if (!ready || account) return;
    let cancelled = false;
    async function refresh() {
      const active = new Map<string, Product>();
      for (let i = 0; i < cart.length; i += 30) {
        const products = await currentBag(cart.slice(i, i + 30).map((item) => item.slug));
        if (cancelled) return;
        if (!Array.isArray(products) || !products.every(isProduct)) throw Error();
        for (const product of products) active.set(product.slug, product);
      }
      set(
        cart.flatMap((item) => {
          const product = active.get(item.slug);
          return product ? [{ ...product, quantity: item.quantity }] : [];
        }),
      );
      message("");
    }
    refresh().catch(() => {
      if (!cancelled) message("Could not check availability. Please reload the page.");
    });
    return () => {
      cancelled = true;
    };
  }, [cart, account, ready]);
  return {
    items: account ? cart : available.flatMap(product => {
      const line = cart.find(item => item.slug === product.slug);
      return line ? [{ ...product, quantity: line.quantity }] : [];
    }),
    message: !ready ? "Checking your bag…" : account ? "" : status,
    busy,
    isPending,
    change,
    revision,
  };
}
