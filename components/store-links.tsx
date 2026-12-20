"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function StoreLinks({ categories }: { categories: string[] }) {
  const path = usePathname();
  const params = useSearchParams();
  const active = path === "/" ? "Home" : path === "/catalog"
    ? params.get("saved") === "1" ? null : params.get("category") || "Shop"
    : path.startsWith("/catalog/") ? "Shop" : null;
  return <nav aria-label="Store">
    {["Home", "Shop", ...categories].map(label => (
      <Link key={label} aria-current={active === label ? "page" : undefined}
        href={label === "Home" ? "/" : label === "Shop" ? "/catalog" : "/catalog?category=" + label}>
        {label}
      </Link>
    ))}
  </nav>;
}
