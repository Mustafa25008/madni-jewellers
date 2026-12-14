import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "../../../../components/gallery";
import { Purchase, ProductGrid } from "../../../../components/product-card";
import { productSlug } from "../../../../lib/catalog";
import { getPiece, getCollection } from "../../../../lib/store";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug.length > 100 || !productSlug.test(slug)) notFound();
  const [result, collection] = await Promise.all([getPiece(slug), getCollection()]);
  if (result === null) notFound();
  if (!result) return <section className="container section">Product temporarily unavailable</section>;
  const { product, preview } = result;
  const related = collection.items.filter(item => item.slug !== slug).slice(0, 4);
  return <section className="container section">
    <Link href="/catalog">← Back to shop</Link>
    <article className="detail">
      <Gallery key={slug} product={product} />
      <div>
        {preview && <p>Design preview · Sample product</p>}
        <small>{product.category}</small>
        <h1>{product.name}</h1>
        <p>{product.material}</p>
        <h2>{product.price === undefined ? "Price on request" : "Rs. " + product.price.toLocaleString("en-US")}</h2>
        <p>{product.description}</p>
        {product.demo && <p className="notice">Sample design · Illustrative photo
          {typeof product.photoSource === "string" && product.photoSource.startsWith("https://unsplash.com/photos/") &&
            <> · <a href={product.photoSource} target="_blank" rel="noopener noreferrer">Photo credit</a></>}
        </p>}
        <Purchase product={product} />
        <Link href="/cart">View shopping bag</Link>
      </div>
    </article>
    {related.length > 0 && <div className="section">
      <h2>You may also like</h2>
      <ProductGrid {...collection} items={related} />
    </div>}
  </section>;
}
