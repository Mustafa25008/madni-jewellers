"use client";
import { useEffect, useState } from "react";
import { catalogBatch } from "../app/actions";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useShopping } from "./shopping-provider";
import { ProductGrid } from "./product-card";
import type { Product } from "../lib/catalog";

export function Shop(props: {
  items: Product[];
  hasNextPage: boolean;
  preview: boolean;
  unavailable: boolean;
  category: string;
  saved: boolean;
}) {
  const [items, setItems] = useState(props.items);
  const [failed, retry] = useState(false);
  const [attempt, repeat] = useState(0);
  useEffect(() => {
    if (!props.hasNextPage) return;
    let active = true;
    async function load() {
      for (let page = 2; active; page++) {
        const result = await catalogBatch(page).catch(() => null);
        if (!active) return;
        if (!result) {
          retry(true);
          return;
        }
        setItems((old) => [...new Map([...old, ...result.items].map((p) => [p.slug, p])).values()]);
        if (!result.more) return;
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [props.hasNextPage, attempt]);
  const [categories, setCategories] = useState(props.category ? [props.category] : []);
  const [query, search] = useState(""),
    [purity, choose] = useState(""),
    [sort, sortBy] = useState("Featured");
  const [low, min] = useState(""),
    [high, max] = useState(""),
    [page, show] = useState(1);
  const { favourites } = useShopping();
  useEffect(() => {
    if (location.hash === "#search") document.getElementById("search")?.focus();
  }, []);
  const all = items.filter((i) => !props.saved || favourites.includes(i.slug));
  const names = Array.from(new Set([...all.map((i) => i.category || "Other"), ...categories]));
  const results = all.filter(
    (p) =>
      (!categories.length || categories.includes(p.category || "Other")) &&
      (!purity || p.material?.startsWith(purity)) &&
      (!low || (p.price ?? 0) >= Number(low)) &&
      (!high || (p.price ?? Infinity) <= Number(high)) &&
      p.name.toLowerCase().includes(query.toLowerCase().trim()),
  );
  if (sort === "Newest") results.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  if (sort.includes("price"))
    results.sort((a, b) => ((a.price ?? 0) - (b.price ?? 0)) * (sort === "Lowest price" ? 1 : -1));
  const pages = Math.ceil(results.length / 9),
    current = Math.min(page, pages) || 1;
  const [expanded, expand] = useState(false);
  const count = categories.length + Number(!!purity) + Number(!!(low || high));
  const cap = Math.max(1, ...all.map((p) => p.price ?? 0));
  return (
    <section className="container storePage">
      <div className="crumb">
        <Link href="/">Home</Link> › {props.saved ? "Favourites" : "Shop"}
      </div>
      <div className="row">
        <div>
          <h1>{props.saved ? "Favourites" : "All Jewellery"}</h1>
          <p>
            Showing {Math.min(results.length - (current - 1) * 9, 9)} of {results.length} pieces
          </p>
        </div>
        <label className="sort">
          Sort by{" "}
          <select
            value={sort}
            onChange={(e) => {
              sortBy(e.target.value);
              show(1);
            }}
          >
            {["Featured", "Newest", "Lowest price", "Highest price"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="shop">
        <aside onChange={() => show(1)}>
          <div className="row">
            <h3>Filters</h3>
            <button
              className="plain filterToggle"
              aria-controls="shop-options"
              aria-expanded={expanded}
              onClick={() => expand(!expanded)}
            >
              <SlidersHorizontal size={16} /> Filters {count > 0 && "(" + count + ")"}{" "}
              <ChevronDown size={16} />
            </button>
            {(count>0 || !!query) && <button
              className="plain"
              onClick={() => {
                setCategories([]);
                choose("");
                min("");
                max("");
                search("");
                show(1);
              }}
            >
              Clear all
            </button>}
          </div>
          <input
            type="search"
            id="search"
            aria-label="Search jewellery"
            placeholder="Search jewellery"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div id="shop-options" data-expanded={expanded}>
            <h3>Category</h3>
            {names.map((n) => (
              <label key={n}>
                <input
                  type="checkbox"
                  checked={categories.includes(n)}
                  onChange={(e) =>
                    setCategories(
                      e.target.checked ? [...categories, n] : categories.filter((v) => v !== n),
                    )
                  }
                />
                {n}
                <span>{all.filter((i) => (i.category || "Other") === n).length}</span>
              </label>
            ))}
            <h3>Gold purity</h3>
            <div className="pills">
              {["18K", "21K", "22K", "24K"].map((n) => (
                <button
                  key={n}
                  aria-pressed={purity === n}
                  onClick={() => {
                    choose(purity === n ? "" : n);
                    show(1);
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <h3>Price range (PKR)</h3>
            <input
              type="range"
              aria-label="Maximum price"
              min={0}
              max={cap}
              value={high || cap}
              onChange={(e) => max(e.target.value)}
            />
            <div className="duo">
              <input
                type="number"
                min={0}
                aria-label="Minimum price"
                value={low}
                placeholder="0"
                onChange={(e) => min(e.target.value)}
              />
              <input
                type="number"
                min={0}
                aria-label="Maximum price in rupees"
                value={high}
                placeholder={String(cap)}
                onChange={(e) => max(e.target.value)}
              />
            </div>
          </div>
        </aside>
        <div>
          {failed && (
            <button
              onClick={() => {
                retry(false);
                repeat(attempt + 1);
              }}
            >
              Could not load all pieces. Retry
            </button>
          )}
          <ProductGrid {...props} items={results.slice((current - 1) * 9, current * 9)} />
          {pages > 1 && (
            <div className="pills pages">
              {Array.from({ length: pages }, (_, i) => (
                <button
                  key={i}
                  aria-pressed={current === i + 1}
                  onClick={() => {
                    show(i + 1);
                    window.scrollTo(0, 0);
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
