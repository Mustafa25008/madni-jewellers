import { useEffect, useState } from "react";
import { currentBag } from "../app/actions";
import { isProduct, type Product } from "../lib/catalog";
import { readList } from "./product-card";

export function useBag() {
  const [items, setItems] = useState<Product[]>([]);
  const [message, setMessage] = useState("Checking your bag…");
  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      const bag = readList("bag");
      const active = new Map<string, Product>();
      for (let i = 0; i < bag.length; i += 30) {
        const products = await currentBag(bag.slice(i, i + 30).map(item => item.slug));
        if (cancelled) return;
        if (!Array.isArray(products) || !products.every(isProduct)) throw Error();
        for (const product of products) active.set(product.slug, product);
      }
      const available = bag.flatMap(item => {
        const product = active.get(item.slug);
        return product ? [{ ...product, quantity: item.quantity }] : [];
      });
      setItems(available);
      setMessage("");
    }
    refresh().catch(() => {
      if (!cancelled) setMessage("Could not check availability. Please reload the page.");
    });
    return () => { cancelled = true; };
  }, []);
  return { items, setItems, message };
}
