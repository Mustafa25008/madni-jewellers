"use client";
import { useState } from "react";
import { ProductImage, productPhotoUrl } from "./product-image";
import type { Product } from "../lib/catalog";

export function Gallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const images = [...new Set([product.imageUrl, ...(product.images ?? [])].filter(Boolean))];
  const full = productPhotoUrl(images[index]);
  return (
    <div className="storeGallery">
      <a href={full} target="_blank" rel="noreferrer">
        <ProductImage product={{ ...product, imageUrl: images[index] }} priority width={1280} />
      </a>
      {images.length > 1 && (
        <div className="gallery-strip">
          {images.map((imageUrl, i) => (
            <button
              key={imageUrl}
              aria-label={"View photo " + (i + 1)}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <ProductImage width={256} sizes="120px" product={{ ...product, imageUrl }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
