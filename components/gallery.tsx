"use client";
import { useState } from "react";
import { ProductImage } from "./product-image";
import type { Product } from "../lib/catalog";

export function Gallery({product}:{product:Product}) {
  const [index,setIndex]=useState(0);
  const images=[...new Set([product.imageUrl,...(product.images??[])].filter(Boolean))];
  return <div>
    <ProductImage product={{...product,imageUrl:images[index]}} priority/>
    {images.length>1&&<div className="gallery-strip">
      {images.map((imageUrl,i)=><button key={imageUrl} aria-label={"View photo "+(i+1)} aria-pressed={i===index} onClick={()=>setIndex(i)}>
        <ProductImage product={{...product,imageUrl}}/>
      </button>)}
    </div>}
  </div>;
}
