import Image from "next/image";
import type { Product } from "../lib/catalog";

export function productPhotoUrl(value?: string) {
  if (value) {
    try {
      const url = new URL(value);
      if (url.origin === "https://res.cloudinary.com" &&
        !url.username && !url.password && /^\/[^/]+\/image\/upload\//.test(url.pathname)) {
        return url.href;
      }
    } catch {
      // Unusable media is displayed with the same fallback as missing media.
    }
  }
}

export function ProductImage({ product, priority = false, width = 1000 }: { product: Product; priority?: boolean; width?: number }) {
  const src = productPhotoUrl(product.imageUrl)?.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_limit,w_" + width + "/");
  return (
    <div className="product-image">
      {src ? <Image src={src} alt={product.name} fill unoptimized loading={priority ? "eager" : "lazy"} /> : <img src="/icons/Gem3.svg" alt="" />}
    </div>
  );
}
