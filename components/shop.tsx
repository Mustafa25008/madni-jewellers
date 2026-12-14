"use client";

import { useEffect, useState } from "react";
import { ProductGrid, readList } from "./product-card";
import type { Product } from "../lib/catalog";

type ShopProps = {
  items: Product[];
  preview: boolean;
  unavailable: boolean;
  category: string;
  saved: boolean;
};

export function Shop(props: ShopProps) {
  const [category, setCategory] = useState(props.category);
  const [query, setQuery] = useState("");
  const [purity, setPurity] = useState("");
  const [order, setOrder] = useState("Newest");
  const [saved, setSaved] = useState<Product[]>([]);
  useEffect(() => {
    const refresh = () => setSaved(readList("saved"));
    refresh();
    window.addEventListener("list-change", refresh);
    return () => window.removeEventListener("list-change", refresh);
  }, []);
  const categories = new Set(["Necklaces", "Rings", "Bangles", "Earrings", "Bridal", "Chains", "Sets"]);
  for (const item of props.items) if (item.category) categories.add(item.category);
  const results = props.items.filter(item =>
    (!props.saved || saved.some(entry => entry.slug === item.slug)) &&
    (!category || category === item.category) &&
    (!purity || item.material?.startsWith(purity)) &&
    item.name.toLowerCase().includes(query.trim().toLowerCase()));
  if (order !== "Newest") {
    results.sort((a, b) => ((a.price ?? 0) - (b.price ?? 0)) * (order === "Lowest price" ? 1 : -1));
  }
  return <section className="container section">
    <div className="row">
      <h1>{props.saved ? "Saved pieces" : "Shop jewellery"}</h1>
      <select aria-label="Sort" value={order} onChange={event => setOrder(event.target.value)}>
        {["Newest", "Lowest price", "Highest price"].map(label => <option key={label}>{label}</option>)}
      </select>
    </div>
    <div className="shop">
      <aside>
        <input type="search" id="search" aria-label="Search jewellery" placeholder="Search jewellery" value={query} onChange={event => setQuery(event.target.value)} />
        <h3>Category</h3>
        {["", ...categories].map(name => <label key={name}>
          <input type="radio" name="category" checked={name === category} onChange={() => setCategory(name)} /> {name || "All jewellery"}
        </label>)}
        <h3>Gold purity</h3>
        <select value={purity} onChange={event => setPurity(event.target.value)} aria-label="Gold purity">
          <option value="">All purities</option>
          {["18K", "21K", "22K", "24K"].map(value => <option key={value}>{value}</option>)}
        </select>
      </aside>
      <div><ProductGrid {...props} items={results} /></div>
    </div>
  </section>;
}
