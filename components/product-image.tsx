import Image from "next/image";
import type { Product } from "../lib/catalog";

export function ProductImage({ product, priority = false }: { product: Product; priority?: boolean }) {
  let src: string | undefined;
  if (product.imageUrl) {
    try {
      const url = new URL(product.imageUrl);
      if (url.origin === "https://res.cloudinary.com" &&
        !url.username && !url.password && /^\/[^/]+\/image\/upload\//.test(url.pathname)) {
        src = url.href.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_limit,w_1000/");
      }
    } catch {
      // Unusable media is displayed with the same fallback as missing media.
    }
  }

  return (
    <div className="product-image">
      {src ? <Image src={src} alt={product.name} fill unoptimized loading={priority ? "eager" : "lazy"} /> : <img src="/icons/Gem3.svg" alt="" />}
    </div>
  );
}
