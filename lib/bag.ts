import { type Product, isProduct } from "./catalog";
export function money(price?: number) {
  return price === undefined ? "Price on request" : "Rs. " + price.toLocaleString("en-US");
}

export function readList(key: string): Product[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(data)
      ? data.filter(isProduct).map((item: Product) => ({
          ...item,
          quantity: Math.min(10, Math.max(1, Math.floor(Number(item.quantity) || 1))),
        }))
      : [];
  } catch {
    return [];
  }
}
